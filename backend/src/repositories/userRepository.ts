import { prisma } from '../lib/prisma.js';

export const findByUsername = (username: string) =>
  prisma.user.findUnique({
    where: { username },
    include: {
      roles: {
        include: {
          role: true,
        },
      },
    },
  });

export const findById = (id: string) =>
  prisma.user.findUnique({
    where: { id },
    include: {
      roles: {
        include: {
          role: true,
        },
      },
    },
  });

