import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  AccessDeniedException,
  AuthenticationException,
  DomainException,
  OptimisticLockException,
  ResourceNotFoundException,
} from '../kernel/domain-exception.js';
import { toErrorDetail, type ErrorDetail } from './error-detail.js';
import { REQUEST_ID_HEADER } from './request-id.middleware.js';
import { ValidationFailedException } from './validation.js';

const HTTP_CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  413: 'PAYLOAD_TOO_LARGE',
  429: 'TOO_MANY_REQUESTS',
};

function statusOf(exception: DomainException): number {
  if (exception instanceof ResourceNotFoundException) {
    return 404;
  }
  if (exception instanceof AuthenticationException) {
    return 401;
  }
  if (exception instanceof AccessDeniedException) {
    return 403;
  }
  return exception instanceof OptimisticLockException ? 409 : 422;
}

interface RenderedError {
  status: number;
  code: string;
  message: string;
  details: ErrorDetail[];
}

/** The only place that turns an exception into the `{ error }` envelope. */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const traceId = String(response.getHeader(REQUEST_ID_HEADER) ?? '');
    const { status, code, message, details } = this.toError(exception);

    if (status >= 500) {
      const stack = exception instanceof Error ? exception.stack : String(exception);
      this.logger.error(`[${traceId}] ${message}`, stack);
    }

    response.status(status).json({ error: { code, message, details, trace_id: traceId } });
  }

  private toError(exception: unknown): RenderedError {
    if (exception instanceof DomainException) {
      const { code, message, violations } = exception;
      return { status: statusOf(exception), code, message, details: violations.map(toErrorDetail) };
    }

    if (exception instanceof ValidationFailedException) {
      const { message, details } = exception;
      return { status: 422, code: 'VALIDATION_FAILED', message, details };
    }

    if (exception instanceof HttpException && exception.getStatus() < 500) {
      const status = exception.getStatus();
      return {
        status,
        code: HTTP_CODES[status] ?? 'HTTP_ERROR',
        message: exception.message,
        details: [],
      };
    }

    // Never expose the cause: it may hold SQL or data. The trace id links to the log.
    return { status: 500, code: 'INTERNAL_ERROR', message: 'Internal server error.', details: [] };
  }
}
