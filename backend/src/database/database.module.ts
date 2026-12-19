import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { PlatformPrismaService, TenantDb } from './tenant-db';

@Global()
@Module({
  providers: [PrismaService, PlatformPrismaService, TenantDb],
  exports: [PrismaService, PlatformPrismaService, TenantDb],
})
export class DatabaseModule {}
