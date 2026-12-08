import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC, REQUIRED_ROLES } from './decorators.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import type { TokenVerifier } from './token-verifier.js';

function contextWith(authorization?: string) {
  const request: { headers: Record<string, string>; user?: unknown } = {
    headers: authorization ? { authorization } : {},
  };
  const context = {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { context, request };
}

function setup(metadata: Record<string, unknown> = {}) {
  const reflector = { getAllAndOverride: vi.fn((key: string) => metadata[key]) } as unknown as Reflector;
  const verifier = { verify: vi.fn(async () => ({ sub: 'alice-sub', roles: ['utilisateur'] })) };
  const guard = new JwtAuthGuard(reflector, verifier as unknown as TokenVerifier);
  return { guard, verifier };
}

describe('JwtAuthGuard', () => {
  it('laisse passer une route publique sans jeton', async () => {
    const { guard, verifier } = setup({ [IS_PUBLIC]: true });

    await expect(guard.canActivate(contextWith().context)).resolves.toBe(true);
    expect(verifier.verify).not.toHaveBeenCalled();
  });

  it('refuse une requête sans jeton (401)', async () => {
    const { guard } = setup();

    await expect(guard.canActivate(contextWith().context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuse un jeton invalide (401)', async () => {
    const { guard, verifier } = setup();
    verifier.verify.mockRejectedValueOnce(new Error('signature invalide'));

    await expect(guard.canActivate(contextWith('Bearer abc').context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuse un rôle insuffisant (403)', async () => {
    const { guard } = setup({ [REQUIRED_ROLES]: ['admin'] });

    await expect(guard.canActivate(contextWith('Bearer abc').context)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("place l'utilisateur vérifié sur la requête", async () => {
    const { guard } = setup({ [REQUIRED_ROLES]: ['utilisateur'] });
    const { context, request } = contextWith('Bearer abc');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual({ sub: 'alice-sub', roles: ['utilisateur'] });
  });
});
