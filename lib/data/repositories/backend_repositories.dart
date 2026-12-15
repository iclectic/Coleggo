import 'package:dio/dio.dart';

import '../models/app_state.dart';
import '../models/commuter_profile.dart';
import '../models/notification_record.dart';
import '../services/backend_api_client.dart';
import 'repository_interfaces.dart';

class BackendAuthRepository implements AuthRepository {
  BackendAuthRepository(this._client);
  final BackendApiClient _client;

  @override
  Future<RepositoryResult<AuthUser>> register({
    required String email,
    required String password,
    required String firstName,
    required String initials,
    required String worksiteId,
    required String homeArea,
    required String corridor,
    required Set<int> days,
    required int arrivalMinutes,
    required int departureMinutes,
    required CommuteRole role,
    int availableSeats = 0,
    String? vehicleSummary,
    String? vehicleColour,
    String? vehicleRegistration,
  }) async {
    try {
      final response = await _client.post<Map<String, dynamic>>(
        '/auth/register',
        data: {
          'email': email,
          'password': password,
          'firstName': firstName,
          'initials': initials,
          'worksiteId': worksiteId,
          'homeArea': homeArea,
          'corridor': corridor,
          'days': days.toList(),
          'arrivalMinutes': arrivalMinutes,
          'departureMinutes': departureMinutes,
          'role': role.name,
          'availableSeats': availableSeats,
          'vehicleSummary': vehicleSummary,
          'vehicleColour': vehicleColour,
          'vehicleRegistration': vehicleRegistration,
        },
      );
      final data = response.data!;
      await _saveAuthTokens(data);
      return RepositoryResult.data(
        _mapAuthUser(data['user'] as Map<String, dynamic>),
      );
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<AuthUser>> login(
    String email,
    String password,
  ) async {
    try {
      final response = await _client.post<Map<String, dynamic>>(
        '/auth/login',
        data: {'email': email, 'password': password},
      );
      final data = response.data!;
      await _saveAuthTokens(data);
      return RepositoryResult.data(
        _mapAuthUser(data['user'] as Map<String, dynamic>),
      );
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<String>> beginOidcLogin({
    String state = 'coleggo',
  }) async {
    try {
      final response = await _client.get<Map<String, dynamic>>(
        '/auth/oidc/start',
        queryParameters: {'state': state},
      );
      final authorizeUrl = response.data!['authorizeUrl'] as String?;
      if (authorizeUrl == null || authorizeUrl.isEmpty) {
        return const RepositoryResult.failure(
          'Workplace sign-in is not available.',
        );
      }
      return RepositoryResult.data(authorizeUrl);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<AuthUser>> completeOidcLogin({
    required String code,
    String? worksiteId,
  }) async {
    try {
      final response = await _client.post<Map<String, dynamic>>(
        '/auth/oidc/callback',
        data: {'code': code, if (worksiteId != null) 'worksiteId': worksiteId},
      );
      final data = response.data!;
      await _saveAuthTokens(data);
      return RepositoryResult.data(
        _mapAuthUser(data['user'] as Map<String, dynamic>),
      );
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<Map<String, dynamic>>> loadSocialOauthStatus() async {
    try {
      final response = await _client.get<Map<String, dynamic>>(
        '/auth/oauth/status',
      );
      return RepositoryResult.data(response.data ?? const {});
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<String>> beginSocialLogin({
    required String provider,
    String state = 'coleggo',
  }) async {
    try {
      final response = await _client.get<Map<String, dynamic>>(
        '/auth/oauth/$provider/start',
        queryParameters: {'state': state},
      );
      final authorizeUrl = response.data?['authorizeUrl'] as String?;
      if (authorizeUrl == null || authorizeUrl.isEmpty) {
        return const RepositoryResult.failure(
          'That sign-in provider is not available.',
        );
      }
      return RepositoryResult.data(authorizeUrl);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<AuthUser>> completeSocialLogin({
    required String provider,
    required String code,
    String? worksiteId,
  }) async {
    try {
      final response = await _client.post<Map<String, dynamic>>(
        '/auth/oauth/$provider/callback',
        data: {'code': code, if (worksiteId != null) 'worksiteId': worksiteId},
      );
      final data = response.data!;
      await _saveAuthTokens(data);
      return RepositoryResult.data(
        _mapAuthUser(data['user'] as Map<String, dynamic>),
      );
    } on DioException catch (e) {
      final data = e.response?.data;
      if (data is Map && data['needsLink'] == true) {
        return RepositoryResult.failure(
          data['error'] as String? ??
              'An account already uses this email. Sign in with email and password, then link this provider.',
        );
      }
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> linkSocialProvider({
    required String provider,
    required String code,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/auth/oauth/$provider/link',
        data: {'code': code},
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> unlinkSocialProvider({
    required String provider,
  }) async {
    try {
      await _client.delete<Map<String, dynamic>>('/auth/oauth/$provider/link');
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<Map<String, dynamic>>> loadSignInMethods() async {
    try {
      final response = await _client.get<Map<String, dynamic>>(
        '/auth/oauth/identities',
      );
      return RepositoryResult.data(response.data ?? const {});
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> setPassword({
    required String password,
    String? currentPassword,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/auth/set-password',
        data: {
          'password': password,
          if (currentPassword != null) 'currentPassword': currentPassword,
        },
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<List<Map<String, dynamic>>>>
  listSocialIdentities() async {
    try {
      final response = await _client.get<Map<String, dynamic>>(
        '/auth/oauth/identities',
      );
      final items = (response.data?['identities'] as List<dynamic>? ?? const [])
          .cast<Map<String, dynamic>>();
      return RepositoryResult.data(items);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<AuthUser>> registerAccount({
    required String email,
    required String password,
    required String firstName,
    required String worksiteId,
    String? invitationCode,
  }) async {
    try {
      final response = await _client.post<Map<String, dynamic>>(
        '/auth/register-account',
        data: {
          'email': email,
          'password': password,
          'firstName': firstName,
          'worksiteId': worksiteId,
          if (invitationCode != null) 'invitationCode': invitationCode,
        },
      );
      final data = response.data!;
      await _saveAuthTokens(data);
      return RepositoryResult.data(
        _mapAuthUser(data['user'] as Map<String, dynamic>),
      );
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  Future<void> _saveAuthTokens(Map<String, dynamic> data) async {
    final access =
        (data['accessToken'] as String?) ?? (data['token'] as String);
    await _client.saveToken(access);
    final refresh = data['refreshToken'] as String?;
    if (refresh != null && refresh.isNotEmpty) {
      await _client.saveRefreshToken(refresh);
    }
  }

  @override
  Future<RepositoryResult<AuthUser>> currentUser() async {
    try {
      final response = await _client.get<Map<String, dynamic>>('/auth/me');
      return RepositoryResult.data(
        _mapAuthUser(response.data!['user'] as Map<String, dynamic>),
      );
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<bool>> verifyWorkplaceEmail(
    String email,
    String code,
  ) async {
    try {
      final response = await _client.post<Map<String, dynamic>>(
        '/auth/verify-workplace',
        data: {'email': email, 'code': code},
      );
      return RepositoryResult.data(response.data!['verified'] as bool);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<AuthUser>> migrateLocalState(
    AppState localState,
  ) async {
    final profile = localState.profile;
    final commute = localState.commute;
    if (profile == null || commute == null) {
      return const RepositoryResult.failure(
        'No local profile or commute to migrate.',
      );
    }
    final payload = {
      'profile': {
        'firstName': profile.firstName,
        'initials': profile.initials,
        'homeArea': profile.homeArea,
        'corridor': profile.corridor,
        'days': profile.days.toList(),
        'arrivalMinutes': profile.arrivalMinutes,
        'departureMinutes': profile.departureMinutes,
        'role': profile.role.name,
        'availableSeats': profile.availableSeats,
        'vehicleSummary': profile.vehicleSummary,
        'vehicleColour': profile.vehicleColour,
        'vehicleRegistration': profile.vehicleRegistration,
      },
      'commute': {
        'days': commute.days.toList(),
        'arrivalMinutes': commute.arrivalMinutes,
        'departureMinutes': commute.departureMinutes,
      },
      'circles': localState.circles
          .map(
            (circle) => {
              'name': circle.name,
              'shiftLabel': circle.shiftPattern.kind.name,
              'days': circle.days.toList(),
              'departureWindow': _formatWindow(
                circle.departureWindowStartMinutes,
                circle.departureWindowEndMinutes,
              ),
              'seats': circle.availableSeats,
            },
          )
          .toList(),
    };
    try {
      final response = await _client.post<Map<String, dynamic>>(
        '/auth/migrate',
        data: payload,
      );
      return RepositoryResult.data(
        _mapAuthUser(response.data!['user'] as Map<String, dynamic>),
      );
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  String _formatWindow(int startMinutes, int endMinutes) {
    String two(int value) => value.toString().padLeft(2, '0');
    return '${two(startMinutes ~/ 60)}:${two(startMinutes % 60)}-'
        '${two(endMinutes ~/ 60)}:${two(endMinutes % 60)}';
  }

  @override
  Future<RepositoryResult<Map<String, dynamic>>> exportAccountData() async {
    try {
      final response = await _client.get<Map<String, dynamic>>('/auth/export');
      return RepositoryResult.data(response.data ?? const <String, dynamic>{});
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> deleteAccount() async {
    try {
      await _client.delete<void>('/auth/account');
      await _client.clearToken();
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<void> logout() async {
    try {
      final refresh = await _client.getRefreshToken();
      if (refresh != null && refresh.isNotEmpty) {
        await _client.post<void>('/auth/logout', data: {
          'refreshToken': refresh,
        });
      }
    } catch (_) {
      // Best-effort server revoke; always clear the local session.
    } finally {
      await _client.clearToken();
    }
  }

  @override
  Future<void> logoutEverywhere() async {
    try {
      await _client.post<void>('/auth/logout-all');
    } catch (_) {
      // Best-effort server revoke; always clear the local session.
    } finally {
      await _client.clearToken();
    }
  }

  AuthUser _mapAuthUser(Map<String, dynamic> json) {
    final profile = json['profile'] as Map<String, dynamic>?;
    return AuthUser(
      id: json['id'] as String,
      email: json['email'] as String,
      profile: profile == null ? null : _mapProfile(profile),
    );
  }

  CommuterProfile _mapProfile(Map<String, dynamic> json) {
    final worksite = json['worksite'] as Map<String, dynamic>?;
    final workplace = worksite?['workplace'] as Map<String, dynamic>?;
    return CommuterProfile(
      id: json['id'] as String,
      firstName: json['firstName'] as String,
      initials: json['initials'] as String,
      role: CommuteRole.values.byName(json['role'] as String),
      workplaceId: workplace?['id'] as String? ?? '',
      worksiteId: worksite?['id'] as String? ?? '',
      homeArea: json['homeArea'] as String,
      corridor: json['corridor'] as String,
      days: (json['days'] as List<dynamic>).cast<int>().toSet(),
      arrivalMinutes: json['arrivalMinutes'] as int,
      departureMinutes: json['departureMinutes'] as int,
      availableSeats: json['availableSeats'] as int? ?? 0,
      vehicleSummary: json['vehicleSummary'] as String?,
      vehicleColour: json['vehicleColour'] as String?,
      vehicleRegistration: json['vehicleRegistration'] as String?,
      verifiedWorkplace: json['workplaceVerified'] as bool? ?? false,
    );
  }
}

class BackendNotificationRepository implements NotificationRepository {
  BackendNotificationRepository(this._client);
  final BackendApiClient _client;

  @override
  Future<RepositoryResult<CommuteNotification>> create({
    required CommuteNotificationType type,
    required String title,
    required String body,
    required CommuteNotificationPriority priority,
    String? contextRoute,
  }) async {
    // Backend mode reads notifications from GET /notifications after server writes.
    return RepositoryResult.failure(
      'Notifications are created by the server in backend mode.',
    );
  }

  @override
  Future<RepositoryResult<List<CommuteNotification>>> markRead({
    required List<CommuteNotification> notifications,
    required String notificationId,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/notifications/$notificationId/read',
      );
    } on DioException {
      // fall through to local update
    }
    return RepositoryResult.data(
      notifications
          .map((n) => n.id == notificationId ? n.copyWith(read: true) : n)
          .toList(),
    );
  }

  @override
  Future<RepositoryResult<List<CommuteNotification>>> markAllRead({
    required List<CommuteNotification> notifications,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>('/notifications/read-all');
    } on DioException {
      // fall through to local update
    }
    return RepositoryResult.data(
      notifications.map((n) => n.copyWith(read: true)).toList(),
    );
  }
}
