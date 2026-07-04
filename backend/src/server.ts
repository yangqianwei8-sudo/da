import dotenv from 'dotenv';
import app from './app.js';
import { logger } from './utils/logger.js';

dotenv.config();

const port = Number(process.env.PORT) || 4000;

app
  .listen(port, () => {
    logger.info({ port }, 'Backend service started');
  })
  .on('error', (error) => {
    logger.error({ error }, 'Failed to start backend service');
    process.exit(1);
  });

