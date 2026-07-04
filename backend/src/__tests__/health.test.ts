import request from 'supertest';

vi.mock('../routes/index.js', async () => {
  const { Router } = await import('express');
  const router = Router();
  return { default: router };
});

vi.mock('../middleware/requestLogger.js', () => ({
  requestLogger: (_req: unknown, _res: unknown, next: () => void) => next(),
}));

let app: typeof import('../app.js').default;

beforeAll(async () => {
  ({ default: app } = await import('../app.js'));
});

describe('GET /api/health', () => {
  it('responds with service status details', async () => {
    const response = await request(app).get('/api/health').expect(200);

    expect(response.body).toMatchObject({
      status: 'ok',
    });
    expect(typeof response.body.timestamp).toBe('string');
    expect(typeof response.body.version).toBe('string');
  });
});

