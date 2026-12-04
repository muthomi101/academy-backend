import { ForbiddenException, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let guard: RolesGuard;

  const makeContext = (role?: string): ExecutionContext => {
    const request = { user: role ? { role } : undefined };

    return {
      getHandler: () => function handler() {},
      getClass: () => class Controller {},
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  beforeEach(() => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['trainer']),
    } as unknown as Reflector;

    guard = new RolesGuard(reflector);
  });

  it('allows a matching role', () => {
    expect(guard.canActivate(makeContext('trainer'))).toBe(true);
  });

  it('rejects a different role', () => {
    expect(() => guard.canActivate(makeContext('trainee'))).toThrow(
      ForbiddenException,
    );
  });

  it('rejects an unauthenticated or roleless user', () => {
    expect(() => guard.canActivate(makeContext())).toThrow(ForbiddenException);
  });

  it('allows routes without role metadata', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(undefined),
    } as unknown as Reflector;

    expect(new RolesGuard(reflector).canActivate(makeContext())).toBe(true);
  });
});
