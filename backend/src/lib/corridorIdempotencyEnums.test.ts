import { CorridorBand, HttpMethod } from '@prisma/client';
import { toHttpMethod } from './httpMethod';

describe('corridor and idempotency enums', () => {
  it('exposes the closed CorridorBand set', () => {
    expect(Object.values(CorridorBand).sort()).toEqual(['long', 'medium', 'short']);
  });

  it('exposes the closed HttpMethod set', () => {
    expect(Object.values(HttpMethod).sort()).toEqual([
      'DELETE',
      'GET',
      'HEAD',
      'OPTIONS',
      'PATCH',
      'POST',
      'PUT',
    ]);
  });

  it('maps Express methods onto HttpMethod', () => {
    expect(toHttpMethod('post')).toBe(HttpMethod.POST);
    expect(toHttpMethod('PATCH')).toBe(HttpMethod.PATCH);
    expect(toHttpMethod('weird')).toBe(HttpMethod.POST);
    expect(toHttpMethod(undefined)).toBe(HttpMethod.POST);
  });
});
