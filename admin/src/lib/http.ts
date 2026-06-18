// Design Ref: §4.0 — route error wrapper
import {
  AppError,
  jsonErrorResponse,
  jsonSuccessResponse,
} from '@push-community/shared';
import { ZodError } from 'zod';

export function handleRoute(
  handler: (request: Request, context?: unknown) => Promise<Response>,
) {
  return async (request: Request, context?: unknown): Promise<Response> => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof AppError) {
        return jsonErrorResponse(error);
      }
      if (error instanceof ZodError) {
        const fieldErrors: Record<string, string> = {};
        for (const issue of error.issues) {
          const key = issue.path.join('.') || 'body';
          fieldErrors[key] = issue.message;
        }
        return jsonErrorResponse(
          new AppError('VALIDATION_ERROR', '입력값을 확인해 주세요.', {
            fieldErrors,
          }),
        );
      }
      console.error(error);
      return Response.json(
        {
          error: {
            code: 'INTERNAL_ERROR',
            message: '서버 오류가 발생했습니다.',
          },
        },
        { status: 500 },
      );
    }
  };
}

export { jsonSuccessResponse };
