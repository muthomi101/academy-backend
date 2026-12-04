import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum UserRole {
  TRAINER = 'trainer',
  TRAINEE = 'trainee',
}

@Schema({
  timestamps: true,
  toJSON: {
    transform: (_document, returnedObject: Record<string, unknown>) => {
      delete returnedObject.password;
      return returnedObject;
    },
  },
  toObject: {
    transform: (_document, returnedObject: Record<string, unknown>) => {
      delete returnedObject.password;
      return returnedObject;
    },
  },
})
export class User extends Document {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true,
  })
  email: string;

  @Prop({ required: true, select: false })
  password: string;

  @Prop({ required: true, enum: Object.values(UserRole), index: true })
  role: UserRole;

  @Prop({ trim: true })
  phone?: string;

  @Prop({ trim: true })
  institution?: string;

  @Prop({ default: '', trim: true })
  admNo: string;

  @Prop({ default: false, index: true })
  isActive: boolean;

  @Prop({ type: [String], default: [] })
  skills: string[];

  @Prop({ type: [String], default: [] })
  projects: string[];

  @Prop()
  lastLogin?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index({ role: 1, isActive: 1 });
