
import request from 'supertest';
import app from '../server.js';

describe('API Health Check', () => {
  test('should return 200 and API status ok', async () => {
    const response = await request(app).get('/api/health');

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});
