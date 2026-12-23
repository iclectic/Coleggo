import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';

import 'token_storage_service.dart';

class BackendApiClient {
  BackendApiClient({
    required TokenStorageService tokenStorage,
    String baseUrl = const String.fromEnvironment(
      'COLEGGO_API_BASE_URL',
      defaultValue: 'http://localhost:3000',
    ),
  })  : _tokenStorage = tokenStorage,
        _dio = Dio(
          BaseOptions(
            baseUrl: baseUrl,
            connectTimeout: const Duration(seconds: 10),
            receiveTimeout: const Duration(seconds: 10),
            headers: {'Content-Type': 'application/json'},
          ),
        ) {
    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final token = await _tokenStorage.readToken();
          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
        onError: (error, handler) {
          if (kDebugMode) {
            print('Backend API error: ${error.requestOptions.path} ${error.message}');
          }
          handler.next(error);
        },
      ),
    );
  }

  final Dio _dio;
  final TokenStorageService _tokenStorage;

  Future<void> saveToken(String token) => _tokenStorage.writeToken(token);
  Future<void> saveRefreshToken(String token) =>
      _tokenStorage.writeRefreshToken(token);
  Future<void> clearToken() => _tokenStorage.deleteToken();
  Future<String?> getToken() => _tokenStorage.readToken();
  Future<String?> getRefreshToken() => _tokenStorage.readRefreshToken();

  Future<Response<T>> get<T>(
    String path, {
    Map<String, dynamic>? queryParameters,
    Options? options,
  }) async {
    return _dio.get<T>(
      path,
      queryParameters: queryParameters,
      options: options,
    );
  }

  Future<Response<T>> post<T>(
    String path, {
    Object? data,
    String? idempotencyKey,
    Map<String, String>? headers,
  }) async {
    final merged = <String, String>{
      if (headers != null) ...headers,
      if (idempotencyKey != null) 'Idempotency-Key': idempotencyKey,
    };
    return _dio.post<T>(
      path,
      data: data,
      options: merged.isEmpty ? null : Options(headers: merged),
    );
  }

  Future<Response<T>> put<T>(
    String path, {
    Object? data,
    String? idempotencyKey,
  }) async {
    return _dio.put<T>(
      path,
      data: data,
      options: idempotencyKey == null
          ? null
          : Options(headers: {'Idempotency-Key': idempotencyKey}),
    );
  }

  Future<Response<T>> patch<T>(
    String path, {
    Object? data,
    String? idempotencyKey,
  }) async {
    return _dio.patch<T>(
      path,
      data: data,
      options: idempotencyKey == null
          ? null
          : Options(headers: {'Idempotency-Key': idempotencyKey}),
    );
  }

  Future<Response<T>> delete<T>(String path) async {
    return _dio.delete<T>(path);
  }
}

class ApiException implements Exception {
  ApiException(this.message, {this.statusCode, this.retryAfterSeconds});
  final String message;
  final int? statusCode;
  final int? retryAfterSeconds;

  @override
  String toString() => 'ApiException($statusCode): $message';
}

/// Seconds until the client may retry after a 429, from header or JSON body.
int? parseRetryAfterSeconds(Response<dynamic>? response) {
  if (response == null) return null;
  final header = response.headers.value('retry-after');
  if (header != null) {
    final fromHeader = int.tryParse(header.trim());
    if (fromHeader != null && fromHeader > 0) return fromHeader;
  }
  final data = response.data;
  if (data is Map<String, dynamic>) {
    final raw = data['retryAfterSeconds'];
    if (raw is int && raw > 0) return raw;
    if (raw is num && raw > 0) return raw.round();
    if (raw is String) {
      final fromBody = int.tryParse(raw.trim());
      if (fromBody != null && fromBody > 0) return fromBody;
    }
  }
  return null;
}

/// True when [message] is a rate-limit failure surfaced by [handleDioError].
bool isRateLimitedFailure(String? message) {
  if (message == null || message.isEmpty) return false;
  final lower = message.toLowerCase();
  return lower.contains('too many') ||
      lower.contains('rate limit') ||
      RegExp(r'please wait \d+ seconds?').hasMatch(lower);
}

/// Seconds parsed from [handleDioError] wait copy, if present.
int? parseWaitSecondsFromMessage(String? message) {
  if (message == null || message.isEmpty) return null;
  final match = RegExp(r'Please wait (\d+) seconds?').firstMatch(message);
  if (match == null) return null;
  return int.tryParse(match.group(1)!);
}

/// Delay before automatically retrying an outbox flush after a rate limit.
int outboxRetryDelaySeconds(
  String? message, {
  int fallback = 30,
  int cap = 60,
}) {
  final parsed = parseWaitSecondsFromMessage(message) ?? fallback;
  if (parsed < 1) return 1;
  if (parsed > cap) return cap;
  return parsed;
}

String handleDioError(DioException error) {
  final response = error.response;
  String? message;
  if (response != null && response.data is Map<String, dynamic>) {
    final data = response.data as Map<String, dynamic>;
    final errorMessage = data['error'] as String?;
    if (errorMessage != null && errorMessage.isNotEmpty) {
      message = errorMessage;
    }
  }
  if (response?.statusCode == 429) {
    final retryAfter = parseRetryAfterSeconds(response);
    final base = (message != null && message.isNotEmpty)
        ? message
            .replaceFirst(RegExp(r'\s*Try again shortly\.?\s*$'), '')
            .trim()
        : 'Too many requests';
    if (retryAfter == null) {
      return base.endsWith('.') ? base : '$base.';
    }
    final wait = retryAfter == 1
        ? 'Please wait 1 second.'
        : 'Please wait $retryAfter seconds.';
    final lead = base.endsWith('.') ? base : '$base.';
    return '$lead $wait';
  }
  if (message != null && message.isNotEmpty) return message;
  if (error.type == DioExceptionType.connectionTimeout ||
      error.type == DioExceptionType.connectionError) {
    return 'Could not reach the Coleggo server. Please check your connection.';
  }
  return 'Something went wrong. Please try again.';
}
