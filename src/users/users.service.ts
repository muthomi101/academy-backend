import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { User, UserRole } from './schemas/user.schema';

/**
 * Canonicalizes a phone number for comparison: drops spaces/dashes/
 * brackets and rewrites a leading trunk 0 (or a bare 254 country code)
 * to the +254 form, so stored and supplied numbers match regardless of
 * the format each was entered in.
 */
function normalizePhone(phone: string): string {
  const trimmed = phone.trim().replace(/[\s\-()]/g, '');
  if (trimmed.startsWith('+')) return trimmed;
  if (/^254\d+$/.test(trimmed)) return `+${trimmed}`;
  if (trimmed.startsWith('0')) return `+254${trimmed.slice(1)}`;
  return trimmed;
}

@Injectable()
export class UsersService {
  private readonly bcryptRounds = 12;

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const email = createUserDto.email.trim().toLowerCase();

    const existing = await this.userModel
      .findOne({ email })
      .select('_id')
      .lean();
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(
      createUserDto.password,
      this.bcryptRounds,
    );

    try {
      const user = new this.userModel({
        ...createUserDto,
        email,
        role: UserRole.TRAINEE,
        password: hashedPassword,
        isActive: false,
      });

      return await user.save();
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException('Email already registered');
      }
      throw error;
    }
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userModel
      .findOne({ email: email.trim().toLowerCase() })
      .select('+password')
      .exec();
  }

  /**
   * Resets a password after verifying the supplied phone matches the
   * one on file for the account (any role). Returns false — without
   * hashing — for an unknown email, an account with no phone on file,
   * or a phone mismatch, so callers can fail generically. The account's
   * isActive state is deliberately left unchanged.
   */
  async resetPassword(
    email: string,
    phone: string,
    newPassword: string,
  ): Promise<boolean> {
    const user = await this.userModel
      .findOne({ email: email.trim().toLowerCase() })
      .exec();

    if (!user?.phone) return false;
    if (normalizePhone(user.phone) !== normalizePhone(phone)) return false;

    const hashedPassword = await bcrypt.hash(newPassword, this.bcryptRounds);
    const result = await this.userModel
      .updateOne(
        { _id: user._id },
        // Bumping tokenVersion revokes every outstanding access token.
        { $set: { password: hashedPassword }, $inc: { tokenVersion: 1 } },
      )
      .exec();

    return result.matchedCount > 0;
  }

  async findById(id: string): Promise<User | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return this.userModel.findById(id).exec();
  }

  async getTrainees(
    page: number | string = 1,
    limit: number | string = 50,
  ): Promise<{
    data: User[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const safePage = Math.max(1, Math.floor(Number(page)) || 1);
    const safeLimit = Math.min(
      100,
      Math.max(1, Math.floor(Number(limit)) || 50),
    );

    const filter = { role: UserRole.TRAINEE };
    const [data, total] = await Promise.all([
      this.userModel
        .find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .lean()
        .exec(),
      this.userModel.countDocuments(filter),
    ]);

    return {
      data: data as unknown as User[],
      meta: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  }

  async activateTrainee(traineeId: string): Promise<User> {
    if (!Types.ObjectId.isValid(traineeId)) {
      throw new NotFoundException('Trainee not found');
    }

    const trainee = await this.userModel
      .findOneAndUpdate(
        { _id: traineeId, role: UserRole.TRAINEE },
        { $set: { isActive: true } },
        { returnDocument: 'after' },
      )
      .exec();

    if (!trainee) throw new NotFoundException('Trainee not found');
    return trainee;
  }

  async updateProfile(userId: string, body: UpdateProfileDto): Promise<User> {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    const allowedFields = [
      'admNo',
      'skills',
      'projects',
      'institution',
      'phone',
    ] as const;
    const update: Record<string, unknown> = {};

    for (const field of allowedFields) {
      if (body[field] !== undefined) update[field] = body[field];
    }

    if (!Object.keys(update).length) {
      throw new BadRequestException('No permitted profile fields supplied');
    }

    Object.assign(user, update);
    return user.save();
  }
}
