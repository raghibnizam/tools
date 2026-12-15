import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ToolUsageDocument = HydratedDocument<ToolUsage>;

@Schema({ timestamps: true })
export class ToolUsage {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  tool!: string; // 'converter' | 'compressor'

  @Prop({ required: true })
  date!: string; // 'YYYY-MM-DD'

  @Prop({ default: 0 })
  count!: number;
}

export const ToolUsageSchema = SchemaFactory.createForClass(ToolUsage);

// Ek user, ek tool, ek din — sirf ek record
ToolUsageSchema.index({ userId: 1, tool: 1, date: 1 }, { unique: true });