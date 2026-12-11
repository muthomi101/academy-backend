import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum UserRole {
  TRAINER = 'trainer',
  TRAINEE = 'trainee',
}

@Schema({
  timestamps: true,
  versionKey: false,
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
  @Prop({ required: true, trim: true, maxlength: 100 })
  name: string;

  @Prop({
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  })
  email: string;

  @Prop({ required: true, select: false })
  password: string;

  @Prop({ required: true, enum: Object.values(UserRole) })
  role: UserRole;

  @Prop({ trim: true, maxlength: 30 })
  phone?: string;

  @Prop({ trim: true, maxlength: 200 })
  institution?: string;

  @Prop({ default: '', trim: true, maxlength: 50 })
  admNo: string;

  @Prop({ default: false })
  isActive: boolean;

  // Bumped on password reset; access tokens embed the value at login
  // (claim `tv`) and JwtStrategy rejects tokens with a stale value.
  @Prop({ default: 0 })
  tokenVersion: number;

  @Prop({ type: [String], default: [] })
  skills: string[];

  @Prop({ type: [String], default: [] })
  projects: string[];

  @Prop({ type: Date })
  lastLogin?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
// Supports UsersService.getTrainees: filter by role, newest first.
UserSchema.index({ role: 1, createdAt: -1 });
