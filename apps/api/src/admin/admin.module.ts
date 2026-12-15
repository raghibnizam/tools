import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminGuard } from './admin.guard';
import { UsersModule } from '../users/users.module';
import { MongooseModule } from '@nestjs/mongoose';
import { ToolUsage, ToolUsageSchema } from '../usage/tool-usage.schema';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [MongooseModule.forFeature([
      { name: ToolUsage.name, schema: ToolUsageSchema },
    ]),UsersModule, SettingsModule],
  controllers: [AdminController],
  providers: [AdminGuard],
})
export class AdminModule {}