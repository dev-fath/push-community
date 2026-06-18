// Design Ref: §6.1 — application error codes
export const ERROR_CODES = [
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'POST_ARCHIVED',
  'VALIDATION_ERROR',
  'PROFANITY_DETECTED',
  'RATE_LIMITED',
  'ALREADY_REPORTED',
  'PUSH_ALREADY_SENT',
  'TERMS_REQUIRED',
  'MERGE_SAME_UID',
  'MERGE_NOT_ANONYMOUS',
  'MERGE_TARGET_ANONYMOUS',
  'MERGE_ALREADY_DONE',
  'ACCOUNT_DELETE_PARTIAL',
  'MFA_REQUIRED',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

const HTTP_STATUS: Record<ErrorCode, number> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  POST_ARCHIVED: 403,
  VALIDATION_ERROR: 400,
  PROFANITY_DETECTED: 400,
  RATE_LIMITED: 429,
  ALREADY_REPORTED: 409,
  PUSH_ALREADY_SENT: 409,
  TERMS_REQUIRED: 403,
  MERGE_SAME_UID: 400,
  MERGE_NOT_ANONYMOUS: 400,
  MERGE_TARGET_ANONYMOUS: 400,
  MERGE_ALREADY_DONE: 409,
  ACCOUNT_DELETE_PARTIAL: 502,
  MFA_REQUIRED: 403,
};

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly fieldErrors?: Record<string, string>;

  constructor(
    code: ErrorCode,
    message: string,
    options?: { fieldErrors?: Record<string, string> },
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = HTTP_STATUS[code];
    this.fieldErrors = options?.fieldErrors;
  }
}

export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    fieldErrors?: Record<string, string>;
  };
}

export function toErrorBody(err: AppError): ApiErrorBody {
  return {
    error: {
      code: err.code,
      message: err.message,
      ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
    },
  };
}

export function jsonErrorResponse(err: AppError): Response {
  return Response.json(toErrorBody(err), { status: err.status });
}

export function jsonSuccessResponse<T>(
  data: T,
  status = 200,
  extra?: Record<string, unknown>,
): Response {
  return Response.json({ data, ...extra }, { status });
}
