import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

@Schema({ timestamps: true, versionKey: false })
export class Journal extends Document {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
  })
  trainee: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 150 })
  title: string;

  @Prop({ required: true, trim: true, maxlength: 5000 })
  description: string;

  @Prop({ trim: true, maxlength: 2048 })
  githubLink?: string;

  @Prop({
    type: [
      {
        trainer: {
          type: MongooseSchema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        comment: { type: String, required: true, trim: true, maxlength: 2000 },
        createdAt: { type: Date, required: true },
        _id: false,
      },
    ],
    default: [],
  })
  comments: {
    trainer: Types.ObjectId;
    comment: string;
    createdAt: Date;
  }[];

  @Prop({ required: true, type: Date })
  date: Date;
}

export type JournalDocument = Journal & Document;
export const JournalSchema = SchemaFactory.createForClass(Journal);
// Supports JournalsService.getJournalsForTrainee: equality on trainee,
// newest-date first (createdAt breaks date ties deterministically).
JournalSchema.index({ trainee: 1, date: -1, createdAt: -1 });
