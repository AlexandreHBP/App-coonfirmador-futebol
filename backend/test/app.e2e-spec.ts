import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health', () =>
    request(app.getHttpServer()).get('/api/health').expect(200).expect({ status: 'ok' }));

  it('GET /api/v1/hello', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/hello').expect(200);
    expect(res.body.message).toBe('Hello World');
    expect(typeof res.body.timestamp).toBe('string');
  });
});
