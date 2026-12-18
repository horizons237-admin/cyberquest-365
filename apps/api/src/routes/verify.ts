import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { verifyCertificate } from '../utils/certificates.js';
import { Errors } from '../utils/errors.js';

const router = Router();

const codeQuery = z.object({
  code: z
    .string()
    .regex(/^[A-Za-z0-9]{8,32}$/, 'Invalid certificate code'),
});

/**
 * Public certificate verification — no auth required.
 * GET /api/verify/:code → { valid: true, certificate } | 404 { valid: false }
 */
router.get('/:code', validate(codeQuery, 'params'), async (req, res, next) => {
  try {
    const { code } = req.params as z.infer<typeof codeQuery>;
    const certificate = await verifyCertificate(code);
    if (!certificate) {
      return next(Errors.notFound('certificate'));
    }
    res.json({ valid: true, certificate });
  } catch (e) {
    next(e);
  }
});

export default router;
