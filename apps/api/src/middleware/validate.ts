import type { Request, Response, NextFunction } from 'express';
import type { ZodSchema } from 'zod';
import { Errors } from '../utils/errors.js';

type Source = 'body' | 'query' | 'params';

export function validate(schema: ZodSchema, source: Source = 'body') {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(
        Errors.validation(
          result.error.flatten().fieldErrors
        )
      );
    }
    (req as unknown as Record<string, unknown>)[source] = result.data;
    next();
  };
}
