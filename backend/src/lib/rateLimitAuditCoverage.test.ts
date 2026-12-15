import fs from 'fs';
import path from 'path';
import { IP_RATE_LIMIT_POLICIES, USER_RATE_LIMIT_POLICIES } from './rateLimit';

/**
 * Guardrail: every HTTP 429 via respondRateLimited in route modules must pass
 * audit metadata so rate_limit_exceeded stays complete as new routes land.
 */
describe('rate-limit audit coverage', () => {
  it('requires audit keyPrefix on every route respondRateLimited call', () => {
    const routesDir = path.join(__dirname, '..', 'routes');
    const files = fs
      .readdirSync(routesDir)
      .filter((name) => name.endsWith('.ts'))
      .map((name) => path.join(routesDir, name));

    const missing: string[] = [];
    for (const file of files) {
      const source = fs.readFileSync(file, 'utf8');
      const callPattern = /respondRateLimited\s*\(/g;
      let match: RegExpExecArray | null;
      while ((match = callPattern.exec(source)) !== null) {
        const start = match.index;
        let depth = 0;
        let end = start;
        for (let i = start; i < source.length; i += 1) {
          const ch = source[i];
          if (ch === '(') depth += 1;
          if (ch === ')') {
            depth -= 1;
            if (depth === 0) {
              end = i + 1;
              break;
            }
          }
        }
        const call = source.slice(start, end);
        if (!/keyPrefix\s*:/.test(call)) {
          const line = source.slice(0, start).split('\n').length;
          missing.push(`${path.basename(file)}:${line}`);
        }
      }
    }

    expect(missing).toEqual([]);
  });

  it('catalogues every route rate-limit prefix in user or IP policies', () => {
    const routesDir = path.join(__dirname, '..', 'routes');
    const routePrefixes = new Set<string>();
    for (const name of fs.readdirSync(routesDir)) {
      if (!name.endsWith('.ts')) continue;
      const source = fs.readFileSync(path.join(routesDir, name), 'utf8');
      for (const match of source.matchAll(/checkRateLimit\(\s*`([^:`]+):/g)) {
        routePrefixes.add(match[1]);
      }
    }

    const policyPrefixes = new Set(
      [...USER_RATE_LIMIT_POLICIES, ...IP_RATE_LIMIT_POLICIES].map((policy) =>
        policy.keyPrefix.replace(/:$/, ''),
      ),
    );

    const missing = [...routePrefixes].filter((prefix) => !policyPrefixes.has(prefix)).sort();
    expect(missing).toEqual([]);
  });
});
