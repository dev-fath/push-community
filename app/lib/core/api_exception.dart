class ApiException implements Exception {
  ApiException({
    required this.code,
    required this.message,
    this.statusCode,
    this.fieldErrors,
  });

  final String code;
  final String message;
  final int? statusCode;
  final Map<String, String>? fieldErrors;

  @override
  String toString() => 'ApiException($code): $message';
}

class ApiErrorBody {
  ApiErrorBody({
    required this.code,
    required this.message,
    this.fieldErrors,
  });

  factory ApiErrorBody.fromJson(Map<String, dynamic> json) {
    final error = json['error'] as Map<String, dynamic>? ?? json;
    final fieldErrorsRaw = error['fieldErrors'] as Map<String, dynamic>?;
    return ApiErrorBody(
      code: error['code'] as String? ?? 'UNKNOWN',
      message: error['message'] as String? ?? '오류가 발생했습니다.',
      fieldErrors: fieldErrorsRaw?.map(
        (key, value) => MapEntry(key, value.toString()),
      ),
    );
  }

  final String code;
  final String message;
  final Map<String, String>? fieldErrors;
}

class PaginationMeta {
  PaginationMeta({
    required this.nextCursor,
    required this.hasMore,
  });

  factory PaginationMeta.fromJson(Map<String, dynamic>? json) {
    if (json == null) {
      return PaginationMeta(nextCursor: null, hasMore: false);
    }
    return PaginationMeta(
      nextCursor: json['nextCursor'] as String?,
      hasMore: json['hasMore'] as bool? ?? false,
    );
  }

  final String? nextCursor;
  final bool hasMore;
}
