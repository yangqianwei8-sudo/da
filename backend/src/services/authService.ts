import bcrypt from 'bcryptjs';
import { HttpError } from '../utils/httpError.js';
import * as userRepository from '../repositories/userRepository.js';
import { signAccessToken } from '../utils/token.js';
import type { User } from '../types/user.js';

export type LoginInput = {
  username: string;
  password: string;
};

type RawUser = Awaited<ReturnType<typeof userRepository.findByUsername>>;

const mapRawUser = (raw: RawUser): (User & { passwordHash: string }) | null => {
  if (!raw) {
    return null;
  }
  return {
    id: raw.id,
    username: raw.username,
    fullName: raw.fullName,
    email: raw.email,
    orgUnitId: raw.orgUnitId,
    passwordHash: raw.passwordHash,
    roles: raw.roles.map((userRole) => userRole.role.name as User['roles'][number]),
  };
};

export const login = async ({ username, password }: LoginInput) => {
  const raw = await userRepository.findByUsername(username);
  const user = mapRawUser(raw);

  if (!user) {
    throw new HttpError(401, 'Invalid username or password');
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    throw new HttpError(401, 'Invalid username or password');
  }

  const { passwordHash: _passwordHash, ...safeUser } = user;
  const token = signAccessToken(safeUser);

  return {
    accessToken: token,
    user: safeUser,
  };
};

