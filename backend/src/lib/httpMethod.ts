import { HttpMethod } from '@prisma/client';

/** Map Express request methods onto the closed HttpMethod set. */
export function toHttpMethod(method: string | undefined): HttpMethod {
  const normalised = (method ?? 'POST').toUpperCase();
  switch (normalised) {
    case 'GET':
      return HttpMethod.GET;
    case 'POST':
      return HttpMethod.POST;
    case 'PUT':
      return HttpMethod.PUT;
    case 'PATCH':
      return HttpMethod.PATCH;
    case 'DELETE':
      return HttpMethod.DELETE;
    case 'HEAD':
      return HttpMethod.HEAD;
    case 'OPTIONS':
      return HttpMethod.OPTIONS;
    default:
      return HttpMethod.POST;
  }
}
