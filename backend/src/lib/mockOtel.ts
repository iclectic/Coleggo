/**
 * In-process mock OpenTelemetry span buffer.
 * Real OTEL exporters stay deferred; this gives on-call a JSON trace dump without a new dependency.
 */

export interface MockSpan {
  traceId: string;
  spanId: string;
  name: string;
  startTimeUnixMs: number;
  endTimeUnixMs: number;
  attributes: Record<string, string | number | boolean>;
  status: 'ok' | 'error';
}

const MAX_SPANS = 500;
const spans: MockSpan[] = [];

export function recordMockSpan(input: {
  name: string;
  durationMs?: number;
  attributes?: Record<string, string | number | boolean>;
  status?: 'ok' | 'error';
  traceId?: string;
}): MockSpan {
  const now = Date.now();
  const durationMs = input.durationMs ?? 0;
  const span: MockSpan = {
    traceId: input.traceId ?? randomHex(16),
    spanId: randomHex(8),
    name: input.name,
    startTimeUnixMs: now - durationMs,
    endTimeUnixMs: now,
    attributes: input.attributes ?? {},
    status: input.status ?? 'ok',
  };
  spans.push(span);
  if (spans.length > MAX_SPANS) {
    spans.splice(0, spans.length - MAX_SPANS);
  }
  return span;
}

export function listMockSpans(limit = 100): MockSpan[] {
  return spans.slice(-Math.max(1, Math.min(limit, MAX_SPANS))).reverse();
}

export function resetMockSpans() {
  spans.length = 0;
}

function randomHex(bytes: number): string {
  let out = '';
  for (let i = 0; i < bytes; i += 1) {
    out += Math.floor(Math.random() * 256)
      .toString(16)
      .padStart(2, '0');
  }
  return out;
}
