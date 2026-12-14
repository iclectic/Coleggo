import { NextFunction, Response } from 'express';
import { toHttpMethod } from './httpMethod';
import { prisma } from './prisma';
import type { AuthRequest } from '../middleware/auth';

export async function withIdempotency(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const keyHeader = req.header('Idempotency-Key');
  if (!keyHeader || !req.userId) {
    next();
    return;
  }

  const method = toHttpMethod(req.method);
  const existing = await prisma.idempotencyKey.findUnique({
    where: {
      userId_key_method_path: {
        userId: req.userId,
        key: keyHeader,
        method,
        path: req.originalUrl,
      },
    },
  });

  if (existing) {
    res.status(existing.statusCode).json(existing.responseBody);
    return;
  }

  const originalJson = res.json.bind(res);
  let persisted = false;
  res.json = ((body: unknown) => {
    const statusCode = res.statusCode || 200;
    if (persisted) {
      return originalJson(body);
    }
    persisted = true;
    // Persist before sending so a follow-up request with the same key cannot
    // race past findUnique and hit business-logic 409s (e.g. join already pending).
    void prisma.idempotencyKey
      .create({
        data: {
          userId: req.userId!,
          key: keyHeader,
          method,
          path: req.originalUrl,
          statusCode,
          responseBody: body as object,
        },
      })
      .catch(() => undefined)
      .then(() => {
        originalJson(body);
      });
    return res;
  }) as typeof res.json;

  next();
}
