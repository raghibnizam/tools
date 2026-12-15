import { Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { ToolUsage, ToolUsageDocument } from './tool-usage.schema';

@Injectable()
export class UsageService {
  constructor(
    @Inject('REDIS_CLIENT') private redis: Redis,
    @InjectModel(ToolUsage.name) private toolUsageModel: Model<ToolUsageDocument>,
  ) {}

  private key(identity: string) {
    return `usage:${identity}:${new Date().toISOString().slice(0, 10)}`;
  }

  async recordUsage(userId: string, tool: string, amount: number) {
  console.log('RECORD USAGE CALLED:', userId, tool, amount);
  const date = new Date().toISOString().slice(0, 10);
  const result = await this.toolUsageModel.updateOne(
    { userId: new Types.ObjectId(userId), tool, date },
    { $inc: { count: amount }, $setOnInsert: { tool, date } },
    { upsert: true },
  );
  console.log('RECORD RESULT:', JSON.stringify(result));
}

  async getCount(identity: string): Promise<number> {
    const val = await this.redis.get(this.key(identity));
    return val ? parseInt(val, 10) : 0;
  }

  async increment(identity: string, amount: number = 1): Promise<number> {
    const k = this.key(identity);
    const script = `
      local updated = redis.call('INCRBY', KEYS[1], tonumber(ARGV[1]))
      if updated == tonumber(ARGV[1]) then
        redis.call('EXPIRE', KEYS[1], 86400)
      end
      return updated
    `;
    return (await this.redis.eval(script, 1, k, amount)) as number;
  }

  async checkAndIncrement(
    identity: string,
    limit: number,
    amount: number = 1,
  ): Promise<{ allowed: boolean; current: number; limit: number }> {
    const k = this.key(identity);
    const script = `
      local current = tonumber(redis.call('GET', KEYS[1]) or '0')
      local amount = tonumber(ARGV[1])
      local limit = tonumber(ARGV[2])
      if current + amount > limit then
        return {0, current}
      end
      local updated = redis.call('INCRBY', KEYS[1], amount)
      if updated == amount then
        redis.call('EXPIRE', KEYS[1], 86400)
      end
      return {1, updated}
    `;
    const result = (await this.redis.eval(script, 1, k, amount, limit)) as [
      number,
      number,
    ];
    return { allowed: result[0] === 1, current: result[1], limit };
  }
}