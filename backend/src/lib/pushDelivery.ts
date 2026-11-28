export interface PushPayload {
  userId: string;
  title: string;
  body: string;
  type: string;
  quietHoursDeferred?: boolean;
}

export interface PushDeliveryRecord extends PushPayload {
  at: number;
  provider: string;
}

export interface PushDeliveryProvider {
  enqueue(payload: PushPayload): Promise<void>;
  listDeliveries(): PushDeliveryRecord[];
  clear(): void;
}

class MockPushDeliveryProvider implements PushDeliveryProvider {
  private readonly deliveries: PushDeliveryRecord[] = [];

  async enqueue(payload: PushPayload): Promise<void> {
    this.deliveries.push({
      ...payload,
      at: Date.now(),
      provider: 'mock',
    });
  }

  listDeliveries(): PushDeliveryRecord[] {
    return [...this.deliveries];
  }

  clear(): void {
    this.deliveries.length = 0;
  }
}

let activeProvider: PushDeliveryProvider = new MockPushDeliveryProvider();

export function getPushDeliveryProvider(): PushDeliveryProvider {
  return activeProvider;
}

/** Test helper to reset mock deliveries. */
export function resetPushDeliveryProvider() {
  activeProvider = new MockPushDeliveryProvider();
}
