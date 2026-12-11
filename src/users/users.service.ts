import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { User, UserRole } from './schemas/user.schema';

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

  async findById(id: string): Promise<User | null> {
    return this.userModel.findById(id).exec();
  }

  async getTrainees(
    page = 1,
    limit = 50,
  ): Promise<{ data: User[]; meta: object }> {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));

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
    const trainee = await this.userModel.findOne({
      _id: traineeId,
      role: UserRole.TRAINEE,
    });

    if (!trainee) throw new NotFoundException('Trainee not found');
    trainee.isActive = true;
    return trainee.save();
  }

  async updateProfile(
    userId: string,
    body: Record<string, unknown>,
  ): Promise<User | null> {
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
