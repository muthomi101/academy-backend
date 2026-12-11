import type { UserRole } from '../users/schemas/user.schema';

/** Shape of `req.user` populated by JwtStrategy.validate(). */
export interface AuthenticatedUser {
  userId: string;
  role: UserRole;
}

export interface AuthenticatedRequest {
  user: AuthenticatedUser;
}
