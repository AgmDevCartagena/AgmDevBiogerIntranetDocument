import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';

const createMockContext = (user?: { role: string }): ExecutionContext => {
  const request = { user };
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
    getHandler: () => jest.fn(),
    getClass: () => jest.fn(),
  } as unknown as ExecutionContext;
};

function createReflectorMock(isPublic: boolean, roles?: string[]) {
  return {
    getAllAndOverride: jest.fn().mockImplementation((key: string) => {
      if (key === IS_PUBLIC_KEY) return isPublic;
      if (key === ROLES_KEY) return roles;
      return undefined;
    }),
  };
}

describe('RolesGuard', () => {
  it('should allow access to public endpoints', () => {
    const reflector = createReflectorMock(true, undefined);
    const guard = new RolesGuard(reflector as unknown as Reflector);

    const context = createMockContext();
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow access when no roles are required', () => {
    const reflector = createReflectorMock(false, undefined);
    const guard = new RolesGuard(reflector as unknown as Reflector);

    const context = createMockContext({ role: 'EDITOR' });
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow access when empty roles array', () => {
    const reflector = createReflectorMock(false, []);
    const guard = new RolesGuard(reflector as unknown as Reflector);

    const context = createMockContext({ role: 'EDITOR' });
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow ADMIN when ADMIN role is required', () => {
    const reflector = createReflectorMock(false, ['ADMIN']);
    const guard = new RolesGuard(reflector as unknown as Reflector);

    const context = createMockContext({ role: 'ADMIN' });
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should deny EDITOR when only ADMIN role is required', () => {
    const reflector = createReflectorMock(false, ['ADMIN']);
    const guard = new RolesGuard(reflector as unknown as Reflector);

    const context = createMockContext({ role: 'EDITOR' });
    expect(guard.canActivate(context)).toBe(false);
  });

  it('should allow EDITOR when ADMIN or EDITOR roles are accepted', () => {
    const reflector = createReflectorMock(false, ['ADMIN', 'EDITOR']);
    const guard = new RolesGuard(reflector as unknown as Reflector);

    const context = createMockContext({ role: 'EDITOR' });
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should deny if no user on request', () => {
    const reflector = createReflectorMock(false, ['ADMIN']);
    const guard = new RolesGuard(reflector as unknown as Reflector);

    const context = createMockContext(undefined);
    expect(guard.canActivate(context)).toBe(false);
  });
});
