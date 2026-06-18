import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/api_client.dart';
import '../core/api_exception.dart';
import '../models/api_models.dart';

class ConfigRepository {
  ConfigRepository(this._client);

  final ApiClient _client;

  Future<PublicConfig> fetchConfig() {
    return _client.getData(
      '/config',
      parser: (json) => parseObject(json, PublicConfig.fromJson),
    );
  }
}

class SettingsRepository {
  SettingsRepository(this._client);

  final ApiClient _client;

  Future<UserSettings> fetchSettings() {
    return _client.getData(
      '/settings',
      parser: (json) => parseObject(json, UserSettings.fromJson),
    );
  }

  Future<UserSettings> acceptTerms(String termsVersion) {
    return _client.putData(
      '/settings/terms',
      data: {'termsVersion': termsVersion},
      parser: (json) => parseObject(json, UserSettings.fromJson),
    );
  }

  Future<void> deleteAccount() => _client.delete('/account');
}

class PostRepository {
  PostRepository(this._client);

  final ApiClient _client;

  Future<(List<PostListItem> items, PaginationMeta pagination)> fetchPosts({
    String? cursor,
    int limit = 20,
  }) async {
    return _client.getPagedData(
      '/posts',
      queryParameters: {
        if (cursor != null) 'cursor': cursor,
        'limit': limit,
      },
      parser: (json) => parseList(json, PostListItem.fromJson),
    );
  }

  Future<PostDetail> fetchPost(String id) {
    return _client.getData(
      '/posts/$id',
      parser: (json) => parseObject(json, PostDetail.fromJson),
    );
  }
}

class CommentRepository {
  CommentRepository(this._client);

  final ApiClient _client;

  Future<List<CommentPublic>> fetchComments(String postId) {
    return _client.getData(
      '/posts/$postId/comments',
      parser: (json) => parseList(json, CommentPublic.fromJson),
    );
  }

  Future<CommentPublic> createComment(String postId, String content) {
    return _client.postData(
      '/posts/$postId/comments',
      data: {'content': content},
      parser: (json) => parseObject(json, CommentPublic.fromJson),
    );
  }

  Future<CommentPublic> updateComment(String commentId, String content) {
    return _client.patchData(
      '/comments/$commentId',
      data: {'content': content},
      parser: (json) => parseObject(json, CommentPublic.fromJson),
    );
  }

  Future<void> deleteComment(String commentId) {
    return _client.delete('/comments/$commentId');
  }

  Future<ReportResult> reportComment(String commentId) {
    return _client.postData(
      '/comments/$commentId/report',
      parser: (json) => parseObject(json, ReportResult.fromJson),
    );
  }
}

class FcmTokenRepository {
  FcmTokenRepository(this._client);

  final ApiClient _client;

  Future<void> upsertToken({
    required String token,
    required String platform,
    bool? pushConsent,
  }) async {
    await _client.dio.put<Map<String, dynamic>>(
      '/fcm-tokens',
      data: {
        'token': token,
        'platform': platform,
        if (pushConsent != null) 'pushConsent': pushConsent,
      },
    );
  }

  Future<void> updateConsent({
    required bool pushConsent,
    String version = '1.0.0',
  }) async {
    await _client.dio.patch<Map<String, dynamic>>(
      '/fcm-tokens/consent',
      data: {'pushConsent': pushConsent, 'version': version},
    );
  }
}

class AuthMergeRepository {
  AuthMergeRepository(this._client);

  final ApiClient _client;

  Future<void> mergeAnonymous({required String fromUid}) async {
    await _client.dio.post<Map<String, dynamic>>(
      '/auth/merge',
      data: {'fromUid': fromUid},
    );
  }
}

final configRepositoryProvider = Provider<ConfigRepository>(
  (ref) => ConfigRepository(ref.watch(apiClientProvider)),
);

final settingsRepositoryProvider = Provider<SettingsRepository>(
  (ref) => SettingsRepository(ref.watch(apiClientProvider)),
);

final postRepositoryProvider = Provider<PostRepository>(
  (ref) => PostRepository(ref.watch(apiClientProvider)),
);

final commentRepositoryProvider = Provider<CommentRepository>(
  (ref) => CommentRepository(ref.watch(apiClientProvider)),
);

final fcmTokenRepositoryProvider = Provider<FcmTokenRepository>(
  (ref) => FcmTokenRepository(ref.watch(apiClientProvider)),
);

final authMergeRepositoryProvider = Provider<AuthMergeRepository>(
  (ref) => AuthMergeRepository(ref.watch(apiClientProvider)),
);
