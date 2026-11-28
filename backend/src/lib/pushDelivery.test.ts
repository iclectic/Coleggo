import {
  getPushDeliveryProvider,
  getPushProviderStatus,
  resetPushDeliveryProvider,
} from './pushDelivery';

describe('push delivery providers', () => {
  afterEach(() => {
    resetPushDeliveryProvider({ NODE_ENV: 'development', PUSH_PROVIDER: 'mock' });
  });

  it('defaults to the mock provider', async () => {
    resetPushDeliveryProvider({ NODE_ENV: 'development', PUSH_PROVIDER: 'mock' });
    const provider = getPushDeliveryProvider();
    expect(provider.name).toBe('mock');
    await provider.enqueue({
      userId: 'user-1',
      title: 'Hello',
      body: 'World',
      type: 'system',
    });
    const deliveries = provider.listDeliveries();
    expect(deliveries).toHaveLength(1);
    expect(deliveries[0]?.status).toBe('queued');
    expect(getPushProviderStatus().active).toBe('mock');
  });

  it('fails closed when FCM is selected without credentials', async () => {
    resetPushDeliveryProvider({ NODE_ENV: 'development', PUSH_PROVIDER: 'fcm' });
    const provider = getPushDeliveryProvider();
    expect(provider.name).toBe('fcm');
    await provider.enqueue({
      userId: 'user-1',
      title: 'Journey confirmed',
      body: 'Your commute is confirmed.',
      type: 'journeyConfirmation',
    });
    const deliveries = provider.listDeliveries();
    expect(deliveries).toHaveLength(1);
    expect(deliveries[0]?.status).toBe('failed');
    expect(deliveries[0]?.error).toMatch(/credentials are not configured/i);
  });

  it('records deferred quiet-hours deliveries without calling the network', async () => {
    resetPushDeliveryProvider({ NODE_ENV: 'development', PUSH_PROVIDER: 'apns' });
    const provider = getPushDeliveryProvider();
    await provider.enqueue({
      userId: 'user-1',
      title: 'Reminder',
      body: 'Confirm tomorrow',
      type: 'confirmationReminder',
      quietHoursDeferred: true,
    });
    expect(provider.listDeliveries()[0]?.status).toBe('deferred');
  });
});
