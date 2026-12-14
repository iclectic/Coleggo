import 'package:coleggo/data/models/commute_request.dart';
import 'package:coleggo/data/repositories/backend_request_repository.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('maps server expiresAt and requesterProfileId from API payload', () {
    final request = mapBackendCommuteRequest({
      'id': 'req-1',
      'circleId': 'circle-1',
      'requesterId': 'user-1',
      'requesterProfileId': 'profile-1',
      'status': 'pending',
      'message': 'Can I join?',
      'createdAt': '2026-12-01T12:00:00.000Z',
      'expiresAt': '2026-12-08T12:00:00.000Z',
    });

    expect(request.requesterProfileId, 'profile-1');
    expect(request.status, CommuteRequestStatus.pending);
    expect(request.createdAt.toUtc().toIso8601String(), '2026-12-01T12:00:00.000Z');
    expect(request.expiresAt.toUtc().toIso8601String(), '2026-12-08T12:00:00.000Z');
  });

  test('falls back to createdAt plus seven days when expiresAt is missing', () {
    final request = mapBackendCommuteRequest({
      'id': 'req-2',
      'circleId': 'circle-1',
      'requesterId': 'user-2',
      'status': 'expired',
      'createdAt': '2026-11-01T08:00:00.000Z',
    });

    expect(request.requesterProfileId, 'user-2');
    expect(request.status, CommuteRequestStatus.expired);
    expect(
      request.expiresAt.toUtc().toIso8601String(),
      '2026-11-08T08:00:00.000Z',
    );
  });
}
