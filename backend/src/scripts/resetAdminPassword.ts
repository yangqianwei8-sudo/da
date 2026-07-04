import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { logger } from '../utils/logger.js';

const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'admin123';

async function main() {
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  const user = await prisma.user.update({
    where: { username: ADMIN_USERNAME },
    data: { passwordHash, status: 'ACTIVE' },
  });
  logger.info({ username: user.username }, 'Admin password reset successfully');
}

main()
  .catch((error) => {
    logger.error({ error }, 'Failed to reset admin password');
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
