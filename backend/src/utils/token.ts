import jwt from 'jsonwebtoken';
import type { User } from '../types/user.js';

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '8h';

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not defined in environment variables');
}

type TokenPayload = {
  sub: string;
  username: string;
  roles: User['roles'];
  orgUnitId?: string | null;
};

export const signAccessToken = (user: User) => {
  const payload: TokenPayload = {
    sub: user.id,
    username: user.username,
    roles: user.roles,
    orgUnitId: user.orgUnitId,
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

export const verifyAccessToken = (token: string) => {
  return jwt.verify(token, JWT_SECRET) as TokenPayload;
};

