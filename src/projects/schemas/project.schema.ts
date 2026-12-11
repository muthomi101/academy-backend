import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

@Schema({ timestamps: true, versionKey: false })
export class Project extends Document {
  @Prop({ required: true, trim: true, maxlength: 150, unique: true })
  name: string;

  @Prop({ trim: true, maxlength: 5000 })
  description?: string;

  @Prop({
    type: [MongooseSchema.Types.ObjectId],
    ref: 'User',
    default: [],
    index: true,
  })
  contributors: Types.ObjectId[];

  @Prop({ trim: true, maxlength: 2048 })
  repoLink?: string;
}

export const ProjectSchema = SchemaFactory.createForClass(Project);
