import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsageService } from './usage.service';
import { UsageController } from './usage.controller';
import { ToolUsage, ToolUsageSchema } from './tool-usage.schema';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: ToolUsage.name, schema: ToolUsageSchema }]),
    SettingsModule,
  ],
  providers: [UsageService],
  controllers: [UsageController],
  exports: [UsageService],
})
export class UsageModule {}