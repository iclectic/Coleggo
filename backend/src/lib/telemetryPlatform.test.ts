import { TelemetryPlatform } from '@prisma/client';
import { toTelemetryPlatform } from './telemetryPlatform';

describe('TelemetryPlatform', () => {
  it('exposes the closed TelemetryPlatform set', () => {
    expect(Object.values(TelemetryPlatform).sort()).toEqual([
      'android',
      'ios',
      'linux',
      'macos',
      'mock',
      'other',
      'web',
      'windows',
    ]);
  });

  it('normalises Flutter TargetPlatform names and pilot aliases', () => {
    expect(toTelemetryPlatform('android')).toBe(TelemetryPlatform.android);
    expect(toTelemetryPlatform('iOS')).toBe(TelemetryPlatform.ios);
    expect(toTelemetryPlatform('macOS')).toBe(TelemetryPlatform.macos);
    expect(toTelemetryPlatform('flutter-test')).toBe(TelemetryPlatform.mock);
    expect(toTelemetryPlatform('unknown-device')).toBe(TelemetryPlatform.other);
    expect(toTelemetryPlatform(undefined)).toBeUndefined();
    expect(toTelemetryPlatform('')).toBeUndefined();
  });
});
