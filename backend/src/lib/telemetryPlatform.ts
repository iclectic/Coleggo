import { TelemetryPlatform } from '@prisma/client';

/** Map Flutter TargetPlatform names and pilot aliases onto TelemetryPlatform. */
export function toTelemetryPlatform(
  raw: string | undefined | null,
): TelemetryPlatform | undefined {
  if (raw == null) return undefined;
  const normalised = raw.trim().toLowerCase();
  if (!normalised) return undefined;
  switch (normalised) {
    case 'android':
      return TelemetryPlatform.android;
    case 'ios':
    case 'iphone':
    case 'ipad':
      return TelemetryPlatform.ios;
    case 'web':
      return TelemetryPlatform.web;
    case 'mock':
    case 'flutter-test':
      return TelemetryPlatform.mock;
    case 'linux':
      return TelemetryPlatform.linux;
    case 'macos':
      return TelemetryPlatform.macos;
    case 'windows':
      return TelemetryPlatform.windows;
    default:
      return TelemetryPlatform.other;
  }
}
