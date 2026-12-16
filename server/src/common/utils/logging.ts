import { HttpException, Logger } from '@nestjs/common';

export const SYSTEM_ACTOR = 'sistema';

export function rethrow(logger: Logger, error: unknown, context: string): never {
  if (!(error instanceof HttpException)) {
    logger.error(context, error instanceof Error ? error.stack : String(error));
  }
  throw error;
}
