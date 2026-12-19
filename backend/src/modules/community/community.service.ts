import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { TenantDb } from '../../database/tenant-db';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { PlatformRole } from '../../common/constants/roles.enum';
import { AnswerPostDto, CreatePostDto } from './community.dto';

const STAFF: string[] = [
  PlatformRole.PLATFORM_ADMIN,
  PlatformRole.ORG_ADMIN,
  PlatformRole.HR_MANAGER,
  PlatformRole.TRAINER,
];

type PostRow = {
  id: string;
  authorId: string;
  authorName: string;
  type: string;
  title: string;
  body: string;
  tags: string[];
  courseId: string | null;
  isAnswered: boolean;
  likedBy: string[];
  replyCount: number;
  createdAt: Date;
};

const view = (p: PostRow) => ({
  id: p.id,
  authorId: p.authorId,
  authorName: p.authorName,
  type: p.type,
  title: p.title,
  body: p.body,
  tags: p.tags,
  courseId: p.courseId,
  isAnswered: p.isAnswered,
  likedBy: p.likedBy,
  replyCount: p.replyCount,
  createdAt: p.createdAt.toISOString(),
});

/** The organization's community: only the people of one organization see its posts (Row-Level Security). */
@Injectable()
export class CommunityService {
  constructor(
    private prisma: PrismaService,
    private db: TenantDb,
  ) {}

  async list(userId: string) {
    const posts = await this.db.forUser(userId, (tx) =>
      tx.communityPost.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
    );
    return { items: posts.map(view) };
  }

  async create(user: AuthenticatedUser, dto: CreatePostDto) {
    if (dto.type === 'announcement' && !STAFF.includes(user.role)) {
      throw new ForbiddenException('Only trainers and administrators can post announcements.');
    }
    const author = await this.prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { fullName: true },
    });
    const post = await this.db.forUser(user.id, (tx, tenantId) =>
      tx.communityPost.create({
        data: {
          tenantId,
          authorId: user.id,
          authorName: author.fullName,
          type: dto.type,
          title: dto.title,
          body: dto.body,
          tags: dto.tags,
          courseId: dto.courseId ?? null,
        },
      }),
    );
    return view(post);
  }

  /** Adds or removes my like in one statement, so two people liking at once never lose a like. */
  async like(userId: string, postId: string, liked: boolean) {
    return this.db.forUser(userId, async (tx) => {
      if (liked) {
        await tx.$executeRaw`UPDATE community_posts SET liked_by = array_append(liked_by, ${userId})
          WHERE id = ${postId}::uuid AND NOT (${userId} = ANY(liked_by))`;
      } else {
        await tx.$executeRaw`UPDATE community_posts SET liked_by = array_remove(liked_by, ${userId})
          WHERE id = ${postId}::uuid`;
      }
      const post = await tx.communityPost.findUnique({ where: { id: postId } });
      if (!post) throw new NotFoundException('Post not found');
      return view(post);
    });
  }

  async setAnswered(user: AuthenticatedUser, postId: string, dto: AnswerPostDto) {
    return this.db.forUser(user.id, async (tx) => {
      const post = await tx.communityPost.findUnique({ where: { id: postId } });
      if (!post) throw new NotFoundException('Post not found');
      if (post.authorId !== user.id && !STAFF.includes(user.role)) {
        throw new ForbiddenException('Only the author or a trainer can mark a question as answered.');
      }
      return view(
        await tx.communityPost.update({
          where: { id: postId },
          data: { isAnswered: dto.isAnswered },
        }),
      );
    });
  }
}
