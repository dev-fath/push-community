import 'package:dio/dio.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'api_exception.dart';
import 'env.dart';
import 'providers.dart';

// Design Ref: §4.0 — Firebase Bearer on User API
class ApiClient {
  ApiClient({
    required AppEnv env,
    required FirebaseAuth firebaseAuth,
  })  : _env = env,
        _firebaseAuth = firebaseAuth {
    _dio = Dio(
      BaseOptions(
        baseUrl: env.apiV1Base,
        connectTimeout: const Duration(seconds: 15),
        receiveTimeout: const Duration(seconds: 15),
        headers: {'Accept': 'application/json'},
      ),
    );

    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final token = await _firebaseAuth.currentUser?.getIdToken();
          if (token != null) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
        onError: (error, handler) {
          final response = error.response;
          if (response?.data is Map<String, dynamic>) {
            final body = ApiErrorBody.fromJson(
              response!.data as Map<String, dynamic>,
            );
            handler.reject(
              DioException(
                requestOptions: error.requestOptions,
                response: response,
                error: ApiException(
                  code: body.code,
                  message: body.message,
                  statusCode: response.statusCode,
                  fieldErrors: body.fieldErrors,
                ),
              ),
            );
            return;
          }
          handler.next(error);
        },
      ),
    );
  }

  final AppEnv _env;
  final FirebaseAuth _firebaseAuth;
  late final Dio _dio;

  AppEnv get env => _env;
  Dio get dio => _dio;

  Future<T> getData<T>(
    String path, {
    Map<String, dynamic>? queryParameters,
    required T Function(Object? json) parser,
  }) async {
    final response = await _dio.get<Map<String, dynamic>>(
      path,
      queryParameters: queryParameters,
    );
    return parser(response.data?['data']);
  }

  Future<(T data, PaginationMeta pagination)> getPagedData<T>(
    String path, {
    Map<String, dynamic>? queryParameters,
    required T Function(Object? json) parser,
  }) async {
    final response = await _dio.get<Map<String, dynamic>>(
      path,
      queryParameters: queryParameters,
    );
    final body = response.data!;
    final pagination = PaginationMeta.fromJson(
      body['pagination'] as Map<String, dynamic>?,
    );
    return (parser(body['data']), pagination);
  }

  Future<T> postData<T>(
    String path, {
    Object? data,
    required T Function(Object? json) parser,
  }) async {
    final response = await _dio.post<Map<String, dynamic>>(path, data: data);
    return parser(response.data?['data']);
  }

  Future<T> patchData<T>(
    String path, {
    Object? data,
    required T Function(Object? json) parser,
  }) async {
    final response = await _dio.patch<Map<String, dynamic>>(path, data: data);
    return parser(response.data?['data']);
  }

  Future<T> putData<T>(
    String path, {
    Object? data,
    required T Function(Object? json) parser,
  }) async {
    final response = await _dio.put<Map<String, dynamic>>(path, data: data);
    return parser(response.data?['data']);
  }

  Future<void> delete(String path) async {
    await _dio.delete<void>(path);
  }
}

final apiClientProvider = Provider<ApiClient>((ref) {
  final env = ref.watch(appEnvProvider);
  final auth = ref.watch(firebaseAuthProvider);
  return ApiClient(env: env, firebaseAuth: auth);
});
