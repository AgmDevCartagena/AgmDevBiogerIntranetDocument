import { ExecutionContext } from '@nestjs/common';
import { CustomThrottlerGuard } from './custom-throttler.guard';

describe('CustomThrottlerGuard', () => {
  let guard: CustomThrottlerGuard;

  beforeEach(() => {
    // Instantiate with minimal dependencies (null since we only test shouldSkip)
    guard = new CustomThrottlerGuard(
      {} as any, // ThrottlerOptions
      {} as any, // StorageService
      {} as any, // Reflector
    );
  });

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

  it('should skip throttling for ADMIN users', async () => {
    const context = createMockContext({ role: 'ADMIN' });

    const result = await (guard as any).shouldSkip(context);

    expect(result).toBe(true);
  });

  it('should not skip throttling for EDITOR users', async () => {
    const context = createMockContext({ role: 'EDITOR' });

    const result = await (guard as any).shouldSkip(context);

    expect(result).toBe(false);
  });

  it('should not skip throttling for unauthenticated requests', async () => {
    const context = createMockContext(undefined);

    const result = await (guard as any).shouldSkip(context);

    expect(result).toBe(false);
  });
});
