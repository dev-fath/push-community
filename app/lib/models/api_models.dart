import '../core/api_exception.dart';

class PublicConfig {
  const PublicConfig({
    required this.termsVersion,
    required this.privacyVersion,
    required this.termsUrl,
    required this.privacyUrl,
  });

  factory PublicConfig.fromJson(Map<String, dynamic> json) {
    return PublicConfig(
      termsVersion: json['termsVersion'] as String,
      privacyVersion: json['privacyVersion'] as String,
      termsUrl: json['termsUrl'] as String,
      privacyUrl: json['privacyUrl'] as String,
    );
  }

  final String termsVersion;
  final String privacyVersion;
  final String termsUrl;
  final String privacyUrl;
}

class UserSettings {
  const UserSettings({
    required this.termsAcceptedAt,
    required this.termsVersion,
  });

  factory UserSettings.fromJson(Map<String, dynamic> json) {
    return UserSettings(
      termsAcceptedAt: json['termsAcceptedAt'] as String,
      termsVersion: json['termsVersion'] as String,
    );
  }

  final String termsAcceptedAt;
  final String termsVersion;
}

class PostListItem {
  const PostListItem({
    required this.id,
    required this.title,
    required this.body,
    required this.publishedAt,
  });

  factory PostListItem.fromJson(Map<String, dynamic> json) {
    return PostListItem(
      id: json['id'] as String,
      title: json['title'] as String,
      body: json['body'] as String,
      publishedAt: DateTime.parse(json['publishedAt'] as String),
    );
  }

  final String id;
  final String title;
  final String body;
  final DateTime publishedAt;
}

class PostDetail extends PostListItem {
  const PostDetail({
    required super.id,
    required super.title,
    required super.body,
    required super.publishedAt,
    required this.status,
    required this.commentsReadOnly,
  });

  factory PostDetail.fromJson(Map<String, dynamic> json) {
    return PostDetail(
      id: json['id'] as String,
      title: json['title'] as String,
      body: json['body'] as String,
      publishedAt: DateTime.parse(json['publishedAt'] as String),
      status: json['status'] as String,
      commentsReadOnly: json['commentsReadOnly'] as bool? ?? false,
    );
  }

  final String status;
  final bool commentsReadOnly;

  bool get isArchived => status == 'archived';
}

class CommentActions {
  const CommentActions({
    required this.canEdit,
    required this.canDelete,
    required this.canReport,
  });

  factory CommentActions.fromJson(Map<String, dynamic> json) {
    return CommentActions(
      canEdit: json['canEdit'] as bool? ?? false,
      canDelete: json['canDelete'] as bool? ?? false,
      canReport: json['canReport'] as bool? ?? false,
    );
  }

  final bool canEdit;
  final bool canDelete;
  final bool canReport;
}

class CommentPublic {
  const CommentPublic({
    required this.id,
    required this.postId,
    required this.userId,
    required this.userDisplayName,
    required this.content,
    this.stub,
    required this.isEdited,
    required this.status,
    required this.reportCount,
    required this.createdAt,
    required this.updatedAt,
    required this.actions,
  });

  factory CommentPublic.fromJson(Map<String, dynamic> json) {
    return CommentPublic(
      id: json['id'] as String,
      postId: json['postId'] as String,
      userId: json['userId'] as String,
      userDisplayName: json['userDisplayName'] as String,
      content: json['content'] as String?,
      stub: json['stub'] as String?,
      isEdited: json['isEdited'] as bool? ?? false,
      status: json['status'] as String,
      reportCount: json['reportCount'] as int? ?? 0,
      createdAt: DateTime.parse(json['createdAt'] as String),
      updatedAt: DateTime.parse(json['updatedAt'] as String),
      actions: CommentActions.fromJson(
        json['actions'] as Map<String, dynamic>? ?? const {},
      ),
    );
  }

  final String id;
  final String postId;
  final String userId;
  final String userDisplayName;
  final String? content;
  final String? stub;
  final bool isEdited;
  final String status;
  final int reportCount;
  final DateTime createdAt;
  final DateTime updatedAt;
  final CommentActions actions;

  String displayText(String? fallbackStub) => content ?? stub ?? fallbackStub ?? '';
}

class ReportResult {
  const ReportResult({
    required this.reportCount,
    required this.status,
  });

  factory ReportResult.fromJson(Map<String, dynamic> json) {
    return ReportResult(
      reportCount: json['reportCount'] as int,
      status: json['status'] as String,
    );
  }

  final int reportCount;
  final String status;
}

T parseObject<T>(
  Object? json,
  T Function(Map<String, dynamic> json) fromJson,
) {
  if (json is! Map<String, dynamic>) {
    throw ApiException(code: 'PARSE_ERROR', message: 'Invalid response shape');
  }
  return fromJson(json);
}

List<T> parseList<T>(
  Object? json,
  T Function(Map<String, dynamic> json) fromJson,
) {
  if (json is! List) {
    return const [];
  }
  return json
      .whereType<Map<String, dynamic>>()
      .map(fromJson)
      .toList(growable: false);
}
