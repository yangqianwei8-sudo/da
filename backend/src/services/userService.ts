import * as userRepository from '../repositories/userRepository.js';
import type { User } from '../types/user.js';

const mapUser = (raw: Awaited<ReturnType<typeof userRepository.findById>>): User | null => {
  if (!raw) {
    return null;
  }

  const roles = raw.roles.map((userRole) => userRole.role.name as User['roles'][number]);

  return {
    id: raw.id,
    username: raw.username,
    fullName: raw.fullName,
    email: raw.email,
    orgUnitId: raw.orgUnitId,
    roles,
  };
};

export const findUserById = async (id: string) => {
  const raw = await userRepository.findById(id);
  return mapUser(raw);
};

export const findUserByUsername = async (username: string) => {
  const raw = await userRepository.findByUsername(username);
  return mapUser(raw);
};

