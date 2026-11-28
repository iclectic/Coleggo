import { listMockSpans, recordMockSpan, resetMockSpans } from './mockOtel';

describe('mockOtel', () => {
  beforeEach(() => resetMockSpans());

  it('records and lists spans newest first', () => {
    recordMockSpan({ name: 'a', durationMs: 1 });
    recordMockSpan({ name: 'b', durationMs: 2, status: 'error' });
    const listed = listMockSpans(10);
    expect(listed[0].name).toBe('b');
    expect(listed[0].status).toBe('error');
    expect(listed).toHaveLength(2);
  });
});
