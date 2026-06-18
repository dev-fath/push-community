import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_exception.dart';
import '../../core/providers.dart';
import '../../models/api_models.dart';
import '../../repositories/user_api_repository.dart';
import '../../services/analytics_service.dart';

class PostDetailState {
  const PostDetailState({
    this.post,
    this.comments = const [],
    this.isLoading = false,
    this.isSubmitting = false,
    this.errorMessage,
  });

  final PostDetail? post;
  final List<CommentPublic> comments;
  final bool isLoading;
  final bool isSubmitting;
  final String? errorMessage;

  PostDetailState copyWith({
    PostDetail? post,
    List<CommentPublic>? comments,
    bool? isLoading,
    bool? isSubmitting,
    String? errorMessage,
    bool clearError = false,
  }) {
    return PostDetailState(
      post: post ?? this.post,
      comments: comments ?? this.comments,
      isLoading: isLoading ?? this.isLoading,
      isSubmitting: isSubmitting ?? this.isSubmitting,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
    );
  }
}

class PostDetailController extends StateNotifier<PostDetailState> {
  PostDetailController(
    this._postRepository,
    this._commentRepository,
    this._analytics,
    this.postId,
  ) : super(const PostDetailState());

  final PostRepository _postRepository;
  final CommentRepository _commentRepository;
  final AnalyticsService _analytics;
  final String postId;

  Future<void> load() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final post = await _postRepository.fetchPost(postId);
      final comments = await _commentRepository.fetchComments(postId);
      await _analytics.logPostView(postId, post.status);
      state = PostDetailState(post: post, comments: comments);
    } catch (error) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: _message(error),
      );
    }
  }

  Future<bool> createComment(String content) async {
    state = state.copyWith(isSubmitting: true, clearError: true);
    try {
      final comment = await _commentRepository.createComment(postId, content);
      await _analytics.logCommentCreate(postId, comment.id);
      state = state.copyWith(
        comments: [comment, ...state.comments],
        isSubmitting: false,
      );
      return true;
    } catch (error) {
      state = state.copyWith(
        isSubmitting: false,
        errorMessage: _message(error),
      );
      return false;
    }
  }

  Future<bool> updateComment(String commentId, String content) async {
    state = state.copyWith(isSubmitting: true, clearError: true);
    try {
      final updated =
          await _commentRepository.updateComment(commentId, content);
      state = state.copyWith(
        comments: [
          for (final comment in state.comments)
            if (comment.id == commentId) updated else comment,
        ],
        isSubmitting: false,
      );
      return true;
    } catch (error) {
      state = state.copyWith(
        isSubmitting: false,
        errorMessage: _message(error),
      );
      return false;
    }
  }

  Future<bool> deleteComment(String commentId) async {
    state = state.copyWith(isSubmitting: true, clearError: true);
    try {
      await _commentRepository.deleteComment(commentId);
      await load();
      state = state.copyWith(isSubmitting: false);
      return true;
    } catch (error) {
      state = state.copyWith(
        isSubmitting: false,
        errorMessage: _message(error),
      );
      return false;
    }
  }

  Future<bool> reportComment(String commentId) async {
    state = state.copyWith(isSubmitting: true, clearError: true);
    try {
      await _commentRepository.reportComment(commentId);
      await _analytics.logCommentReport(commentId);
      await load();
      state = state.copyWith(isSubmitting: false);
      return true;
    } catch (error) {
      state = state.copyWith(
        isSubmitting: false,
        errorMessage: _message(error),
      );
      return false;
    }
  }

  String _message(Object error) {
    if (error is DioException && error.error is ApiException) {
      return (error.error as ApiException).message;
    }
    return '오류가 발생했습니다.';
  }
}

final postDetailControllerProvider = StateNotifierProvider.family<
    PostDetailController, PostDetailState, String>((ref, postId) {
  return PostDetailController(
    ref.watch(postRepositoryProvider),
    ref.watch(commentRepositoryProvider),
    ref.watch(analyticsServiceProvider),
    postId,
  );
});

final currentUserIdProvider = Provider<String?>((ref) {
  return ref.watch(authStateProvider).valueOrNull?.uid;
});
