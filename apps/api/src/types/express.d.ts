import type { PapelCasal } from '@duozelo/shared';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
      };
      coupleId?: string;
      papel?: PapelCasal;
    }
  }
}

export {};
