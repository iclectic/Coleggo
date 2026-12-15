import { createHash, randomInt } from 'crypto';
import { getRuntimeConfig } from './runtimeConfig';

export type WorkEmailVerifyMode = 'mock' | 'live';

export type MockWorkEmailDelivery = {
  to: string;
  subject: string;
  body: string;
  code: string;
  sentAt: string;
};

const mockOutbox: MockWorkEmailDelivery[] = [];

export function workEmailVerifyMode(
  environment = process.env,
): WorkEmailVerifyMode {
  return (environment.WORK_EMAIL_VERIFY_MODE ?? 'mock').toLowerCase() === 'live'
    ? 'live'
    : 'mock';
}

export function hashWorkEmail(email: string): string {
  return createHash('sha256')
    .update(email.trim().toLowerCase())
    .digest('hex');
}

export function hashWorkEmailCode(code: string, userId: string): string {
  const { jwtSecret } = getRuntimeConfig();
  return createHash('sha256')
    .update(`${userId}:${code}:${jwtSecret}`)
    .digest('hex');
}

export function generateWorkEmailCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export function clearMockWorkEmailOutbox(): void {
  mockOutbox.length = 0;
}

export function getMockWorkEmailOutbox(): MockWorkEmailDelivery[] {
  return [...mockOutbox];
}

/** Mock mailbox seam. Live SES/Resend wiring stays deferred. */
export async function deliverWorkEmailVerificationCode(input: {
  to: string;
  code: string;
  workplaceName: string;
}): Promise<{ delivered: boolean; mockCode?: string }> {
  const mode = workEmailVerifyMode();
  if (mode === 'live') {
    // Fail closed until a real mailer is configured after human validation.
    throw new Error(
      'Live work-email delivery is not configured. Keep WORK_EMAIL_VERIFY_MODE=mock for pilot.',
    );
  }

  const subject = `Coleggo workplace verification for ${input.workplaceName}`;
  const body = [
    `Your Coleggo verification code is ${input.code}.`,
    'It expires in 15 minutes.',
    'This confirms mailbox access for a workplace email domain, not driving ability, insurance, criminal history or personal character.',
  ].join(' ');

  mockOutbox.push({
    to: input.to,
    subject,
    body,
    code: input.code,
    sentAt: new Date().toISOString(),
  });
  if (mockOutbox.length > 50) {
    mockOutbox.splice(0, mockOutbox.length - 50);
  }

  return { delivered: true, mockCode: input.code };
}
