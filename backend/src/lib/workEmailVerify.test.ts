import {
  clearMockWorkEmailOutbox,
  deliverWorkEmailVerificationCode,
  generateWorkEmailCode,
  getMockWorkEmailOutbox,
  hashWorkEmail,
  hashWorkEmailCode,
  workEmailVerifyMode,
} from './workEmailVerify';

describe('work email verification helpers', () => {
  beforeEach(() => {
    clearMockWorkEmailOutbox();
    delete process.env.WORK_EMAIL_VERIFY_MODE;
  });

  it('defaults to mock mode and hashes email case-insensitively', () => {
    expect(workEmailVerifyMode()).toBe('mock');
    expect(hashWorkEmail('Asha@Northstar.Example')).toBe(
      hashWorkEmail('asha@northstar.example'),
    );
  });

  it('generates six-digit codes and delivers them to the mock outbox', async () => {
    const code = generateWorkEmailCode();
    expect(code).toMatch(/^\d{6}$/);
    const result = await deliverWorkEmailVerificationCode({
      to: 'asha@northstar.example',
      code,
      workplaceName: 'Northstar Works',
    });
    expect(result.delivered).toBe(true);
    expect(result.mockCode).toBe(code);
    const outbox = getMockWorkEmailOutbox();
    expect(outbox).toHaveLength(1);
    expect(outbox[0]?.to).toBe('asha@northstar.example');
    expect(outbox[0]?.body).toContain(code);
    expect(outbox[0]?.body).toContain('mailbox access');
  });

  it('binds code hashes to the requesting user', () => {
    const code = '246810';
    expect(hashWorkEmailCode(code, 'user-a')).not.toBe(
      hashWorkEmailCode(code, 'user-b'),
    );
  });

  it('fails closed in live mode until a mailer is configured', async () => {
    process.env.WORK_EMAIL_VERIFY_MODE = 'live';
    await expect(
      deliverWorkEmailVerificationCode({
        to: 'asha@northstar.example',
        code: '123456',
        workplaceName: 'Northstar Works',
      }),
    ).rejects.toThrow(/not configured/i);
  });
});
