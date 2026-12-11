import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Journal {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  trainee: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, trim: true })
  description: string;

  @Prop({ trim: true })
  githubLink?: string;

  @Prop({
    type: [
      {
        trainer: { type: Types.ObjectId, ref: 'User', required: true },
        comment: { type: String, required: true, trim: true },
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

  @Prop({ required: true, type: Date, index: true })
  date: Date;
}

export type JournalDocument = Journal & Document;
export const JournalSchema = SchemaFactory.createForClass(Journal);
JournalSchema.index({ trainee: 1, date: -1 });
