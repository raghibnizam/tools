import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  UseGuards,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../users/user.schema';
import { SettingsService } from '../settings/settings.service';
import { AdminGuard } from './admin.guard';
import { ToolUsage, ToolUsageDocument } from '../usage/tool-usage.schema';

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(ToolUsage.name) private toolUsageModel: Model<ToolUsageDocument>,
    private settingsService: SettingsService,
  ) { }

  @Get('usage')
  async usage() {
    return this.toolUsageModel.aggregate([
      {
        $group: {
          _id: { userId: '$userId', tool: '$tool' },
          total: { $sum: '$count' },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id.userId',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          userId: '$_id.userId',
          email: '$user.email',
          tool: '$_id.tool',
          total: 1,
        },
      },
      { $sort: { total: -1 } },
    ]);
  }
  // Saare users
  @Get('users')
  async users() {
    return this.userModel.find().select('-password').lean();
  }

  // Manual premium on/off
  @Patch('users/:id/premium')
  async setPremium(@Param('id') id: string, @Body() body: { isPremium: boolean }) {
    const user = await this.userModel.findByIdAndUpdate(
      id,
      { isPremium: body.isPremium },
      { new: true },
    ).select('-password');
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  // User delete
  @Delete('users/:id')
  async deleteUser(@Param('id') id: string) {
    const res = await this.userModel.findByIdAndDelete(id);
    if (!res) throw new NotFoundException('User not found');
    return { deleted: true };
  }

  // Saari settings padho (flags + limits + pages)
  @Get('settings')
  async getSettings() {
    return this.settingsService.getSettings();
  }

  // Flags aur limits update karo
  @Patch('settings')
  async updateSettings(@Body() body: any) {
    return this.settingsService.update(body);
  }

  // Ek page on/off
  @Patch('pages/enabled')
  async setPage(@Body() body: { path: string; enabled: boolean }) {
    return this.settingsService.setPageEnabled(body.path, body.enabled);
  }
  @Patch('tabs/enabled')
  async setTabEnabled(
    @Body() body: { path: string; tabKey: string; enabled: boolean },
  ) {
    return this.settingsService.setTabEnabled(body.path, body.tabKey, body.enabled);
  }
}
