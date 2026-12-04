import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy {
  constructor(private readonly configService: ConfigService) {}
}
