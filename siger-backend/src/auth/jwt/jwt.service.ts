import { Injectable } from '@nestjs/common';
import jwt, { JwtPayload as JwtPayloadBase } from 'jsonwebtoken';

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error(
      'JWT_SECRET is not defined. Set JWT_SECRET environment variable before starting the application.',
    );
  }
  return secret;
}

export type JwtPayload = JwtPayloadBase & {
  sub: string;
  role: string;
  jti?: string;
};

type SignPayload = {
  sub: string;
  role: string;
  jti?: string;
};

@Injectable()
export class JwtService {
  sign(payload: SignPayload, expiresInSeconds: number): string {
    const { jti, ...rest } = payload;
    return jwt.sign(rest, getSecret(), {
      expiresIn: expiresInSeconds,
      jwtid: jti,
    });
  }

  verify(token: string): JwtPayload | null {
    try {
      const decoded = jwt.verify(token, getSecret());
      return this.toPayload(decoded);
    } catch {
      return null;
    }
  }

  decode(token: string): JwtPayload | null {
    const decoded = jwt.decode(token);
    return this.toPayload(decoded);
  }

  private toPayload(
    decoded: string | JwtPayloadBase | null,
  ): JwtPayload | null {
    if (!decoded || typeof decoded === 'string') return null;
    if (!decoded.sub || typeof decoded.sub !== 'string') return null;
    if (!('role' in decoded) || typeof decoded.role !== 'string') return null;
    return {
      ...decoded,
      sub: decoded.sub,
      role: decoded.role,
      jti: typeof decoded.jti === 'string' ? decoded.jti : undefined,
    };
  }
}
