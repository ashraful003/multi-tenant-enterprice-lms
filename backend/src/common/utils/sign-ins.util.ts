import { PrismaService } from '../../database/prisma.service';

/**
 * After a password changes every device has to sign in again with the new one. Sessions stop the access
 * tokens at once; deleting the refresh tokens stops a phone from quietly getting a new session.
 */
export async function endAllSignIns(prisma: PrismaService, userId: string): Promise<void> {
  await prisma.session.updateMany({ where: { userId }, data: { isRevoked: true } });
  await prisma.refreshToken.deleteMany({ where: { userId } });
}
