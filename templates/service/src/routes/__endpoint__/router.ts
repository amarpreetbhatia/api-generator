import { Router, Request, Response } from 'express';
import { get__Endpoint__ } from '../../services/__endpoint__/service';
import { z } from 'zod';
import { validate } from '../../middleware/validate';

export const __endpoint__Router = Router();

const querySchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(10) });

__endpoint__Router.get('/', validate({ query: querySchema }), async (req: Request, res: Response) => {
  const { limit } = querySchema.parse(req.query);
  const data = await get__Endpoint__();
  res.json({ data, limit });
});


