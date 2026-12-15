import type { NotificationType } from '@prisma/client';
import { getRuntimeConfig } from './runtimeConfig';

export interface PushPayload {
  userId: string;
  title: string;
  body: string;
  type: NotificationType | string;
  contextRoute?: string | null;
  quietHoursDeferred?: boolean;
}

export interface PushDeliveryRecord extends PushPayload {
  at: number;
  provider: string;
  status?: 'queued' | 'sent' | 'failed' | 'deferred';
  error?: string;
}

export interface PushDeliveryProvider {
  name: string;
  enqueue(payload: PushPayload): Promise<void>;
  listDeliveries(): PushDeliveryRecord[];
  clear(): void;
}

class MockPushDeliveryProvider implements PushDeliveryProvider {
  readonly name = 'mock';
  private readonly deliveries: PushDeliveryRecord[] = [];

  async enqueue(payload: PushPayload): Promise<void> {
    this.deliveries.push({
      ...payload,
      at: Date.now(),
      provider: this.name,
      status: payload.quietHoursDeferred ? 'deferred' : 'queued',
    });
  }

  listDeliveries(): PushDeliveryRecord[] {
    return [...this.deliveries];
  }

  clear(): void {
    this.deliveries.length = 0;
  }
}

/**
 * Fail-closed HTTP push provider for future FCM/APNs wiring.
 * Without credentials it records a failed delivery and does not throw into journey flows.
 */
class HttpPushDeliveryProvider implements PushDeliveryProvider {
  readonly name: string;
  private readonly deliveries: PushDeliveryRecord[] = [];
  private readonly endpoint?: string;
  private readonly serverKey?: string;

  constructor(name: 'fcm' | 'apns', endpoint?: string, serverKey?: string) {
    this.name = name;
    this.endpoint = endpoint;
    this.serverKey = serverKey;
  }

  async enqueue(payload: PushPayload): Promise<void> {
    if (payload.quietHoursDeferred) {
      this.deliveries.push({
        ...payload,
        at: Date.now(),
        provider: this.name,
        status: 'deferred',
      });
      return;
    }
    if (!this.endpoint || !this.serverKey) {
      this.deliveries.push({
        ...payload,
        at: Date.now(),
        provider: this.name,
        status: 'failed',
        error: `${this.name.toUpperCase()} credentials are not configured. Delivery blocked (fail closed).`,
      });
      return;
    }
    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.serverKey}`,
        },
        body: JSON.stringify({
          userId: payload.userId,
          notification: {
            title: payload.title,
            body: payload.body,
          },
          data: {
            type: payload.type,
            ...(payload.contextRoute
              ? { contextRoute: payload.contextRoute }
              : {}),
          },
        }),
      });
      this.deliveries.push({
        ...payload,
        at: Date.now(),
        provider: this.name,
        status: response.ok ? 'sent' : 'failed',
        error: response.ok ? undefined : `HTTP ${response.status}`,
      });
    } catch (error) {
      this.deliveries.push({
        ...payload,
        at: Date.now(),
        provider: this.name,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Push delivery failed',
      });
    }
  }

  listDeliveries(): PushDeliveryRecord[] {
    return [...this.deliveries];
  }

  clear(): void {
    this.deliveries.length = 0;
  }
}

let activeProvider: PushDeliveryProvider = createProviderFromEnv();

function createProviderFromEnv(environment = process.env): PushDeliveryProvider {
  const { pushProvider } = getRuntimeConfig(environment);
  if (pushProvider === 'fcm') {
    return new HttpPushDeliveryProvider(
      'fcm',
      environment.FCM_ENDPOINT,
      environment.FCM_SERVER_KEY,
    );
  }
  if (pushProvider === 'apns') {
    return new HttpPushDeliveryProvider(
      'apns',
      environment.APNS_ENDPOINT,
      environment.APNS_SERVER_KEY,
    );
  }
  return new MockPushDeliveryProvider();
}

export function getPushDeliveryProvider(): PushDeliveryProvider {
  return activeProvider;
}

export function getPushProviderStatus() {
  const { pushProvider } = getRuntimeConfig();
  return {
    configured: pushProvider,
    active: activeProvider.name,
    note:
      activeProvider.name === 'mock'
        ? 'Mock push provider for pilot builds. Real FCM/APNs need credentials.'
        : 'HTTP push provider selected. Missing credentials fail closed without crashing journeys.',
  };
}

/** Test helper to reset mock deliveries. */
export function resetPushDeliveryProvider(environment = process.env) {
  activeProvider = createProviderFromEnv(environment);
}

export function __setPushDeliveryProviderForTests(provider: PushDeliveryProvider) {
  activeProvider = provider;
}
