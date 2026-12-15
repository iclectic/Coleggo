import 'package:coleggo/data/services/backend_api_client.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('parseRetryAfterSeconds', () {
    test('prefers Retry-After header', () {
      final response = Response<Map<String, dynamic>>(
        requestOptions: RequestOptions(path: '/metrics'),
        statusCode: 429,
        headers: Headers.fromMap({
          'retry-after': ['42'],
        }),
        data: {'error': 'Too many metrics requests. Try again shortly.', 'retryAfterSeconds': 7},
      );

      expect(parseRetryAfterSeconds(response), 42);
    });

    test('falls back to JSON retryAfterSeconds', () {
      final response = Response<Map<String, dynamic>>(
        requestOptions: RequestOptions(path: '/metrics'),
        statusCode: 429,
        data: {
          'error': 'Too many metrics requests. Try again shortly.',
          'retryAfterSeconds': 12,
        },
      );

      expect(parseRetryAfterSeconds(response), 12);
    });
  });

  group('isRateLimitedFailure', () {
    test('detects wait copy from handleDioError', () {
      expect(
        isRateLimitedFailure('Too many metrics requests. Please wait 15 seconds.'),
        isTrue,
      );
      expect(
        isRateLimitedFailure('Message rate limit exceeded. Please wait a minute.'),
        isTrue,
      );
      expect(isRateLimitedFailure('Profile not found'), isFalse);
      expect(isRateLimitedFailure(null), isFalse);
    });
  });

  group('outboxRetryDelaySeconds', () {
    test('parses wait copy and caps the delay', () {
      expect(
        parseWaitSecondsFromMessage(
          'Too many metrics requests. Please wait 15 seconds.',
        ),
        15,
      );
      expect(
        outboxRetryDelaySeconds(
          'Too many metrics requests. Please wait 15 seconds.',
        ),
        15,
      );
      expect(
        outboxRetryDelaySeconds(
          'Too many metrics requests. Please wait 90 seconds.',
        ),
        60,
      );
      expect(outboxRetryDelaySeconds('Could not reach the Coleggo server.'), 30);
    });
  });

  group('handleDioError', () {
    test('appends wait guidance for HTTP 429', () {
      final error = DioException(
        requestOptions: RequestOptions(path: '/metrics'),
        response: Response<Map<String, dynamic>>(
          requestOptions: RequestOptions(path: '/metrics'),
          statusCode: 429,
          headers: Headers.fromMap({
            'retry-after': ['15'],
          }),
          data: {
            'error': 'Too many metrics requests. Try again shortly.',
            'retryAfterSeconds': 15,
          },
        ),
        type: DioExceptionType.badResponse,
      );

      expect(
        handleDioError(error),
        'Too many metrics requests. Please wait 15 seconds.',
      );
    });

    test('uses singular second when retry after is 1', () {
      final error = DioException(
        requestOptions: RequestOptions(path: '/auth/oauth/status'),
        response: Response<Map<String, dynamic>>(
          requestOptions: RequestOptions(path: '/auth/oauth/status'),
          statusCode: 429,
          headers: Headers.fromMap({
            'retry-after': ['1'],
          }),
          data: {
            'error': 'Too many auth status reads. Try again shortly.',
            'retryAfterSeconds': 1,
          },
        ),
        type: DioExceptionType.badResponse,
      );

      expect(
        handleDioError(error),
        'Too many auth status reads. Please wait 1 second.',
      );
    });
  });
}
