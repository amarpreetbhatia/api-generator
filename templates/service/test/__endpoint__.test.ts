import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

describe('__endpoint__ endpoint', () => {
  it('returns data from GET /api/__endpoint__', async () => {
    const app = createApp();
    const res = await request(app).get('/api/__endpoint__');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data');
  });
});


