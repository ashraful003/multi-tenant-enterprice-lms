import "server-only";
import path from "node:path";
import { MessageChannel, receiveMessageOnPort, Worker, type MessagePort } from "node:worker_threads";

/** The part of node:sqlite's API the website's data layer uses. */
export interface StatementSync {
  get(...params: unknown[]): unknown;
  all(...params: unknown[]): unknown[];
  run(...params: unknown[]): { changes: number | bigint; lastInsertRowid: number | bigint };
}

export interface SqlDatabase {
  exec(sql: string): void;
  prepare(sql: string): StatementSync;
}

type Reply = { ok: true; result: unknown } | { ok: false; error: { message: string; code?: string } };

const ANSWER_TIMEOUT_MS = 30_000;

/**
 * PostgreSQL behind the same synchronous calls the website used with SQLite.
 *
 * The queries run on a worker thread (pg-worker/pg-sync-worker.cjs). This thread posts the request and sleeps on a
 * shared flag until the worker has put the answer in the message port. It blocks the thread for the length of one
 * query (about a millisecond on this computer), the same as SQLite did; there is exactly one connection, so a
 * BEGIN ... COMMIT around several calls is one transaction.
 */
export class PgDatabase implements SqlDatabase {
  private readonly worker: Worker;
  private readonly port: MessagePort;
  private readonly flag: Int32Array;
  private stopped: string | null = null;

  constructor(url: string, schema: string) {
    if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error(`Invalid WEB_DB_SCHEMA "${schema}"`);
    const shared = new SharedArrayBuffer(4);
    this.flag = new Int32Array(shared);
    const channel = new MessageChannel();
    this.port = channel.port1;
    const file = process.env.WEB_PG_WORKER || path.join(process.cwd(), "pg-worker", "pg-sync-worker.cjs");
    this.worker = new Worker(file, {
      workerData: { sab: shared, port: channel.port2, url, schema },
      transferList: [channel.port2],
    });
    this.worker.unref();
    this.worker.on("error", (error) => {
      this.stopped = error.message;
    });
    this.worker.on("exit", () => {
      this.stopped ??= "the PostgreSQL worker stopped";
    });
  }

  get isAlive() {
    return this.stopped === null;
  }

  /** Ends the worker and its connection (used when starting up failed). */
  close(): void {
    this.stopped ??= "closed";
    void this.worker.terminate();
  }

  private call(request: { kind: "exec" | "get" | "all" | "run"; sql: string; params?: unknown[] }): unknown {
    if (this.stopped) throw new Error(`PostgreSQL is not available: ${this.stopped}`);
    Atomics.store(this.flag, 0, 0);
    this.worker.postMessage(request);
    if (Atomics.wait(this.flag, 0, 0, ANSWER_TIMEOUT_MS) === "timed-out") {
      this.stopped = `no answer within ${ANSWER_TIMEOUT_MS / 1000} s`;
      throw new Error(`PostgreSQL did not answer: ${this.stopped}`);
    }
    let received = receiveMessageOnPort(this.port);
    for (let spin = 0; !received && spin < 1000; spin++) received = receiveMessageOnPort(this.port);
    if (!received) throw new Error("PostgreSQL answered with nothing");
    const reply = received.message as Reply;
    if (!reply.ok) {
      const error = new Error(reply.error.message) as Error & { code?: string };
      error.code = reply.error.code;
      throw error;
    }
    return reply.result;
  }

  exec(sql: string): void {
    this.call({ kind: "exec", sql });
  }

  prepare(sql: string): StatementSync {
    return {
      get: (...params) => this.call({ kind: "get", sql, params }) ?? undefined,
      all: (...params) => this.call({ kind: "all", sql, params }) as unknown[],
      run: (...params) => this.call({ kind: "run", sql, params }) as { changes: number; lastInsertRowid: number },
    };
  }
}
