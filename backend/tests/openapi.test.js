import { buildApp } from '../src/app.js';

describe('OpenAPI documentation', () => {
  const app = buildApp();

  afterAll(async () => {
    await app.close();
  });

  test('serves Swagger UI and its OpenAPI document', async () => {
    const ui = await app.inject('/api-docs');
    expect(ui.statusCode).toBe(200);
    expect(ui.headers['content-type']).toContain('text/html');
    expect(ui.body).toContain('Swagger UI');

    const initializer = await app.inject('/api-docs/static/swagger-initializer.js');
    expect(initializer.statusCode).toBe(200);
    expect(initializer.body).toContain("resolveUrl('./json')");

    const response = await app.inject('/api-docs/json');
    expect(response.statusCode).toBe(200);
    const document = response.json();
    expect(document.openapi).toMatch(/^3\./);
    for (const [path, method] of [
      ['/health', 'get'],
      ['/api/requisitions/{id}', 'get'],
      ['/api/requisitions/{id}/open-lines', 'get'],
      ['/api/requisitions/{id}/submit', 'post'],
      ['/api/requisitions/{id}/approve', 'post'],
      ['/api/purchase-orders/{id}', 'get'],
      ['/api/purchase-orders/{id}/open-lines', 'get'],
      ['/api/purchase-orders/{id}/submit', 'post'],
    ]) {
      expect(document.paths[path][method]).toBeDefined();
    }
    for (const path of ['/api/requisitions', '/api/purchase-orders']) {
      expect(document.paths[path].get).toBeDefined();
      expect(document.paths[path].post.requestBody.content['application/json'].schema.properties.lines).toBeDefined();
      expect(document.paths[path].post.responses['201']).toBeDefined();
    }
  });

  test('does not replace existing request validation', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/purchase-orders',
      payload: {},
    });

    expect(response.statusCode).toBe(422);
    expect(response.json()).toEqual({ message: 'vendorName is required' });
  });
});
