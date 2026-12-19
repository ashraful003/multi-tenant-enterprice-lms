import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Prisma } from '@prisma/client';
import { randomBytes } from 'crypto';
import { TenantDb, Tx } from '../../database/tenant-db';
import { ENROLLMENT_COMPLETED, lockedSegmentIds, rollup } from '../progression/progression';
import { Range, mediaComplete } from './integrity.rules';
import { OfflineEntry, RejectReason, RunContext, judgeOfflineRun, signatureValid } from './offline.rules';
import { OfflineSyncDto } from './offline.dto';
import { PlaybackService, statusAfterWatching } from './playback.service';

const isDuplicate = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

export interface SegmentOutcome {
  segmentId: string;
  status: string;
  coveragePct: number;
  maxWatchedSec: number;
  quizUnlocked: boolean;
  nextSegmentUnlocked: boolean;
}

export interface SyncResult {
  batchId: string;
  accepted: number;
  rejected: { seq: number; segmentId: string; reason: RejectReason }[];
  creditedSec: number;
  segments: SegmentOutcome[];
  replayed?: boolean;
}

/** §7.1 POST /learner/offline-telemetry/sync: reconciles signed offline watch batches. */
@Injectable()
export class OfflineSyncService {
  constructor(
    private readonly db: TenantDb,
    private readonly playback: PlaybackService,
    private readonly events: EventEmitter2,
  ) {}

  /** Gives a phone the key it signs its batches with. Registering again replaces the key. */
  async registerDevice(tenantId: string, userId: string, deviceId: string) {
    const secret = randomBytes(32).toString('hex');
    const device = await this.db.run(tenantId, (tx) =>
      tx.offlineDevice.upsert({
        where: { userId_deviceId: { userId, deviceId } },
        create: { tenantId, userId, deviceId, secret },
        update: { secret, createdAt: new Date() },
      }),
    );
    return { deviceId, secret, registeredAt: device.createdAt };
  }

  async sync(tenantId: string, userId: string, dto: OfflineSyncDto, ip?: string): Promise<SyncResult> {
    const outcome = await this.db
      .run(tenantId, (tx) => this.apply(tx, tenantId, userId, dto, ip))
      .catch(async (error) => {
        // two requests with one batch id: the loser returns what the winner stored
        if (!isDuplicate(error)) throw error;
        const stored = await this.stored(tenantId, userId, dto);
        if (!stored) throw error;
        return { result: stored, completed: [] as string[] };
      });
    for (const enrollmentId of outcome.completed) {
      this.events.emit(ENROLLMENT_COMPLETED, { tenantId, userId, enrollmentId });
    }
    return outcome.result;
  }

  private async stored(tenantId: string, userId: string, dto: OfflineSyncDto): Promise<SyncResult | null> {
    return this.db.run(tenantId, async (tx) => {
      const device = await tx.offlineDevice.findUnique({
        where: { userId_deviceId: { userId, deviceId: dto.deviceId } },
      });
      const batch =
        device &&
        (await tx.offlineSyncBatch.findUnique({
          where: { deviceRef_batchId: { deviceRef: device.id, batchId: dto.batchId } },
        }));
      return batch ? { ...(batch.result as unknown as SyncResult), replayed: true } : null;
    });
  }

  private async apply(tx: Tx, tenantId: string, userId: string, dto: OfflineSyncDto, ip?: string) {
    const [device] = await tx.$queryRaw<{ id: string; secret: string; created_at: Date }[]>`
      SELECT id, secret, created_at FROM offline_devices
      WHERE tenant_id = ${tenantId}::uuid AND user_id = ${userId}::uuid AND device_id = ${dto.deviceId}
      FOR UPDATE`;
    if (!device) {
      throw new NotFoundException({
        code: 'OFFLINE_DEVICE_UNKNOWN',
        message: 'This device is not registered for offline watching',
      });
    }
    const entries = dto.entries as OfflineEntry[];
    if (!signatureValid(device.secret, dto.deviceId, dto.batchId, entries, dto.signature)) {
      throw new UnauthorizedException({
        code: 'OFFLINE_SIGNATURE_INVALID',
        message: 'The offline watch record does not match its signature',
      });
    }

    const already = await tx.offlineSyncBatch.findUnique({
      where: { deviceRef_batchId: { deviceRef: device.id, batchId: dto.batchId } },
    });
    if (already)
      return { result: { ...(already.result as unknown as SyncResult), replayed: true }, completed: [] };

    // the server's own clock sets how much device time can be claimed: since the last sync
    const last = await tx.offlineSyncBatch.findFirst({
      where: { deviceRef: device.id },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    const since = last?.createdAt ?? device.created_at;
    const now = new Date();
    const ctx: RunContext = {
      budgetSec: Math.max(0, (now.getTime() - since.getTime()) / 1000),
      spentSec: 0,
      allowanceSec: 0,
      lastMono: new Map(),
    };

    // runs of one segment are judged together, in the order the phone played them
    const ordered = [...entries].sort((a, b) => a.seq - b.seq);
    const runs: OfflineEntry[][] = [];
    for (const entry of ordered) {
      const run = runs[runs.length - 1];
      if (run && run[0].segmentId === entry.segmentId) run.push(entry);
      else runs.push([entry]);
    }

    // one learner's reports are applied one at a time, live heartbeats included
    await tx.$queryRaw`SELECT 1 FROM playback_sessions
      WHERE tenant_id = ${tenantId}::uuid AND user_id = ${userId}::uuid FOR UPDATE`;

    const result: SyncResult = {
      batchId: dto.batchId,
      accepted: 0,
      rejected: [],
      creditedSec: 0,
      segments: [],
    };
    const completed = new Set<string>();
    const touched = new Map<string, SegmentOutcome>();

    for (const run of runs) {
      const segmentId = run[0].segmentId;
      const refuse = (reason: RejectReason) =>
        run.forEach((e) => result.rejected.push({ seq: e.seq, segmentId, reason }));

      let context: Awaited<ReturnType<PlaybackService['segmentContext']>>;
      try {
        context = await this.playback.segmentContext(tx, userId, segmentId);
      } catch (error) {
        if (error instanceof ForbiddenException || error instanceof NotFoundException) {
          refuse('NOT_ENROLLED');
          continue;
        }
        throw error;
      }
      const { segment, enrollment, all, statuses } = context;
      if (lockedSegmentIds(all, statuses).has(segmentId)) {
        refuse('SEGMENT_LOCKED');
        continue;
      }

      const key = { uq_user_segment_progress: { userId, segmentId, cycle: enrollment.cycle } };
      await tx.segmentProgress.upsert({
        where: key,
        create: { tenantId, userId, segmentId, cycle: enrollment.cycle },
        update: {},
      });
      await tx.$queryRaw`SELECT 1 FROM segment_progress
        WHERE user_id = ${userId}::uuid AND segment_id = ${segmentId}::uuid AND cycle = ${enrollment.cycle} FOR UPDATE`;
      const progress = await tx.segmentProgress.findUniqueOrThrow({ where: key });
      const rules = this.playback.rules(segment);

      const judged = judgeOfflineRun(
        rules,
        {
          watchedRanges: progress.watchedRanges as unknown as Range[],
          maxWatchedSec: progress.maxWatchedSec,
          lastSeq: 0,
          scrolledPages: progress.scrolledPages as number[],
          completed: !!progress.firstCompletedAt,
        },
        run,
        ctx,
      );
      result.accepted += judged.accepted.length;
      result.creditedSec += judged.creditedSec;
      for (const r of judged.rejected) result.rejected.push({ ...r, segmentId });

      if (judged.rejected.length) {
        await tx.playbackAuditLog.create({
          data: {
            tenantId,
            userId,
            segmentId,
            playSessionId: dto.batchId,
            eventType: 'OFFLINE_SYNC_REJECTED',
            payloadJson: { deviceId: dto.deviceId, rejected: judged.rejected },
            ipAddress: ip || null,
          },
        });
        await tx.segmentProgress.update({
          where: key,
          data: { integrityViolationsCount: { increment: judged.rejected.length } },
        });
      }

      let saved = progress;
      if (judged.accepted.length) {
        const status = statusAfterWatching(
          progress.status,
          segment,
          mediaComplete(rules, judged.state.watchedRanges, judged.state.scrolledPages),
        );
        const coverage =
          rules.durationSec > 0
            ? (judged.state.watchedRanges as Range[]).reduce((s, [a, b]) => s + (b - a), 0) /
              rules.durationSec
            : 0;
        saved = await tx.segmentProgress.update({
          where: key,
          data: {
            status,
            lastServerHeartbeatAt: now,
            watchedRanges: judged.state.watchedRanges,
            scrolledPages: judged.state.scrolledPages,
            uniqueWatchedSec: (judged.state.watchedRanges as Range[]).reduce((s, [a, b]) => s + (b - a), 0),
            maxWatchedSec: judged.state.maxWatchedSec,
            coveragePct: Math.min(100, coverage * 100),
            lastPositionSec: judged.lastPositionSec ?? progress.lastPositionSec,
            lastSlidePage: judged.lastSlidePage ?? progress.lastSlidePage,
            firstCompletedAt: status === 'COMPLETED' ? (progress.firstCompletedAt ?? now) : undefined,
          },
        });
        statuses.set(segmentId, status);
        if (status !== progress.status) {
          const completion = await rollup(tx, userId, enrollment.id);
          if (completion.completedNow) completed.add(enrollment.id);
        }
      }
      const answer = this.playback.answer(rules, segmentId, all, statuses, saved, null);
      touched.set(segmentId, {
        segmentId,
        status: answer.status,
        coveragePct: answer.coveragePct,
        maxWatchedSec: answer.maxWatchedSec,
        quizUnlocked: answer.quizUnlocked,
        nextSegmentUnlocked: answer.nextSegmentUnlocked,
      });
    }

    result.creditedSec = Math.round(result.creditedSec * 100) / 100;
    result.segments = [...touched.values()];
    await tx.offlineSyncBatch.create({
      data: {
        tenantId,
        deviceRef: device.id,
        batchId: dto.batchId,
        result: result as unknown as Prisma.InputJsonValue,
      },
    });
    return { result, completed: [...completed] };
  }
}
