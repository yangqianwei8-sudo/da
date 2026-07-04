import type { User } from '../types/user.js';

declare global {
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
    interface Request {
      user?: User;
    }
  }
}

export {};

