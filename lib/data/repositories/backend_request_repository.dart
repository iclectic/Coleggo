import 'package:dio/dio.dart';

import '../models/commute_request.dart';
import '../services/backend_api_client.dart';
import 'repository_interfaces.dart';

class BackendCommuteRequestRepository implements CommuteRequestRepository {
  BackendCommuteRequestRepository(this._client);
  final BackendApiClient _client;

  @override
  Future<RepositoryResult<List<CommuteRequest>>> getRequests() async {
    try {
      final response = await _client.get<Map<String, dynamic>>('/requests/mine');
      final requests = (response.data!['requests'] as List<dynamic>? ?? const [])
          .cast<Map<String, dynamic>>()
          .map(_mapRequest)
          .toList();
      return RepositoryResult.data(requests);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  CommuteRequestStatus _mapStatus(String statusName) => switch (statusName) {
        'declined' => CommuteRequestStatus.rejected,
        'accepted' => CommuteRequestStatus.accepted,
        'cancelled' => CommuteRequestStatus.cancelled,
        'expired' => CommuteRequestStatus.expired,
        _ => CommuteRequestStatus.pending,
      };

  CommuteRequest _mapRequest(Map<String, dynamic> json) {
    final statusName = json['status'] as String? ?? 'pending';
    return CommuteRequest(
      id: json['id'] as String,
      requesterProfileId: json['requesterProfileId'] as String? ??
          json['requesterId'] as String? ??
          '',
      type: CommuteRequestType.joinCircle,
      status: _mapStatus(statusName),
      intendedDays: const {},
      windowStartMinutes: 0,
      windowEndMinutes: 0,
      worksiteId: '',
      seatsRequired: 1,
      intent: CommuteArrangementIntent.recurring,
      createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ?? DateTime.now(),
      expiresAt: DateTime.now().add(const Duration(days: 7)),
      circleId: json['circleId'] as String?,
      message: json['message'] as String?,
    );
  }
}
