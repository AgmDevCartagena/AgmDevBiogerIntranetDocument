import { JwtService } from './jwt.service';

describe('JwtService', () => {
  let service: JwtService;
  const originalSecret = process.env.JWT_SECRET;

  beforeAll(() => {
    process.env.JWT_SECRET = 'test-secret-key-for-unit-tests-min-256-bits!!';
  });

  afterAll(() => {
    process.env.JWT_SECRET = originalSecret;
  });

  beforeEach(() => {
    service = new JwtService();
  });

  describe('sign', () => {
    it('should return a valid JWT string with 3 parts', () => {
      const token = service.sign(
        { sub: 'user-1', role: 'ADMIN', jti: 'jti-123' },
        900,
      );
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });

    it('should embed sub and role in the token payload', () => {
      const token = service.sign(
        { sub: 'user-1', role: 'EDITOR', jti: 'jti-456' },
        900,
      );
      const payload = service.decode(token);
      expect(payload!.sub).toBe('user-1');
      expect(payload!.role).toBe('EDITOR');
    });

    it('should set jti in the token', () => {
      const token = service.sign(
        { sub: 'user-1', role: 'ADMIN', jti: 'my-unique-jti' },
        900,
      );
      const payload = service.decode(token);
      expect(payload!.jti).toBe('my-unique-jti');
    });

    it('should set correct expiration', () => {
      const token = service.sign(
        { sub: 'user-1', role: 'ADMIN', jti: 'exp-jti' },
        3600,
      );
      const payload = service.decode(token);
      expect(payload!.exp! - payload!.iat!).toBe(3600);
    });
  });

  describe('verify', () => {
    it('should return payload for a valid token', () => {
      const token = service.sign(
        { sub: 'user-1', role: 'ADMIN', jti: 'jti-123' },
        900,
      );
      const payload = service.verify(token);
      expect(payload).not.toBeNull();
      expect(payload!.sub).toBe('user-1');
      expect(payload!.role).toBe('ADMIN');
      expect(payload!.jti).toBe('jti-123');
    });

    it('should return null for an expired token', () => {
      const token = service.sign(
        { sub: 'user-1', role: 'ADMIN', jti: 'exp-jti' },
        -1,
      );
      expect(service.verify(token)).toBeNull();
    });

    it('should return null for a tampered token', () => {
      const token = service.sign(
        { sub: 'user-1', role: 'ADMIN', jti: 'tamp-jti' },
        900,
      );
      expect(service.verify(token + 'tampered')).toBeNull();
    });

    it('should return null for a garbage string', () => {
      expect(service.verify('not-a-jwt')).toBeNull();
    });
  });

  describe('decode', () => {
    it('should decode without verification', () => {
      const token = service.sign(
        { sub: 'user-1', role: 'EDITOR', jti: 'dec-jti' },
        900,
      );
      const payload = service.decode(token);
      expect(payload).not.toBeNull();
      expect(payload!.sub).toBe('user-1');
      expect(payload!.role).toBe('EDITOR');
    });

    it('should return null for a non-JWT string', () => {
      expect(service.decode('garbage')).toBeNull();
    });

    it('should return null if sub is missing from payload', () => {
      const jwt = require('jsonwebtoken');
      const token = jwt.sign({ role: 'ADMIN' }, process.env.JWT_SECRET, {
        expiresIn: 900,
      });
      expect(service.decode(token)).toBeNull();
    });

    it('should return null if role is missing from payload', () => {
      const jwt = require('jsonwebtoken');
      const token = jwt.sign({ sub: 'user-1' }, process.env.JWT_SECRET, {
        expiresIn: 900,
      });
      expect(service.decode(token)).toBeNull();
    });
  });
});
