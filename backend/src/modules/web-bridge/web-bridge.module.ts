import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ServiceKeyGuard } from '../../common/guards/service-key.guard';
import { WebBridgeController } from './web-bridge.controller';
import { WebBridgeService } from './web-bridge.service';
import { WebAccountsController } from './web-accounts.controller';
import { WebAccountsService } from './web-accounts.service';
import { WebSyncController } from './web-sync.controller';
import { WebSyncService } from './web-sync.service';
import { WebCatalogueController } from './web-catalogue.controller';
import { WebCatalogueService } from './web-catalogue.service';
import { UserDataModule } from '../user-data/user-data.module';

@Module({
  imports: [JwtModule.register({}), UserDataModule],
  controllers: [WebBridgeController, WebAccountsController, WebSyncController, WebCatalogueController],
  providers: [WebBridgeService, WebAccountsService, WebSyncService, WebCatalogueService, ServiceKeyGuard],
})
export class WebBridgeModule {}
