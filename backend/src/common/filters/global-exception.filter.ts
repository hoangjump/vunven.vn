import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { Response, Request } from 'express';
import { QueryFailedError, EntityNotFoundError } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

/**
 * Global Exception Filter — production-grade error handling
 *
 * Handles:
 * - HttpException (NestJS built-in)
 * - ValidationPipe errors (class-validator)
 * - ThrottlerException (rate limiting)
 * - TypeORM QueryFailedError (unique constraint, FK, etc.)
 * - TypeORM EntityNotFoundError
 * - Unhandled errors (catch-all → 500)
 *
 * Features:
 * - Request ID for error tracing
 * - Sanitized error messages in production
 * - Structured logging for 5xx errors
 * - Consistent { success, statusCode, message, ... } format
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');
  private readonly isProduction = process.env.NODE_ENV === 'production';

  catch(exception: unknown, host: ArgumentsHost): void {
    // Only handle HTTP context (skip WebSocket, RPC, etc.)
    if (host.getType() !== 'http') {
      return;
    }

    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // Generate request ID for tracing
    const requestId = (request.headers['x-request-id'] as string) || uuidv4();

    const { status, message, error, details } = this.extractError(exception);

    // Log 5xx errors with full context
    if (status >= 500) {
      this.logger.error(
        `[${requestId}] ${request.method} ${request.url} → ${status}`,
        {
          requestId,
          method: request.method,
          url: request.url,
          ip: request.ip,
          userAgent: request.headers['user-agent'],
          userId: (request as any).user?.id || (request as any).user?.sub,
          error: error,
          message:
            exception instanceof Error ? exception.message : String(exception),
          stack: exception instanceof Error ? exception.stack : undefined,
        },
      );
    } else if (status >= 400) {
      // Log 4xx as warnings (not errors)
      this.logger.warn(
        `[${requestId}] ${request.method} ${request.url} → ${status}: ${message}`,
      );
    }

    const errorResponse: Record<string, unknown> = {
      success: false,
      statusCode: status,
      message,
      error,
      timestamp: new Date().toISOString(),
      path: request.url,
      requestId,
    };

    // Include validation details for 400 errors
    if (details && details.length > 0) {
      errorResponse.details = details;
    }

    response.status(status).json(errorResponse);
  }

  private extractError(exception: unknown): {
    status: number;
    message: string;
    error: string;
    details?: string[];
  } {
    // ── 1. HttpException (includes BadRequest, Unauthorized, Forbidden, etc.) ──
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      // Validation errors from class-validator (BadRequestException with array messages)
      if (
        exception instanceof BadRequestException &&
        typeof exceptionResponse === 'object'
      ) {
        const res = exceptionResponse as Record<string, unknown>;
        const rawMessage = res.message;

        if (Array.isArray(rawMessage)) {
          return {
            status,
            message: 'Validation failed',
            error: 'Bad Request',
            details: rawMessage as string[],
          };
        }
      }

      // Standard HttpException
      if (typeof exceptionResponse === 'string') {
        return { status, message: exceptionResponse, error: exception.name };
      }

      const res = exceptionResponse as Record<string, unknown>;
      return {
        status,
        message: (res.message as string) || exception.message,
        error: (res.error as string) || exception.name,
      };
    }

    // ── 2. ThrottlerException (rate limiting) ──
    if (exception instanceof ThrottlerException) {
      return {
        status: HttpStatus.TOO_MANY_REQUESTS,
        message: 'Quá nhiều yêu cầu, vui lòng thử lại sau',
        error: 'Too Many Requests',
      };
    }

    // ── 3. TypeORM QueryFailedError ──
    if (exception instanceof QueryFailedError) {
      return this.handleQueryFailedError(exception);
    }

    // ── 4. TypeORM EntityNotFoundError ──
    if (exception instanceof EntityNotFoundError) {
      return {
        status: HttpStatus.NOT_FOUND,
        message: 'Không tìm thấy dữ liệu',
        error: 'Not Found',
      };
    }

    // ── 5. SyntaxError (malformed JSON body) ──
    if (exception instanceof SyntaxError && (exception as any).status === 400) {
      return {
        status: HttpStatus.BAD_REQUEST,
        message: 'Invalid JSON in request body',
        error: 'Bad Request',
      };
    }

    // ── 6. Unknown/unhandled errors ──
    if (exception instanceof Error) {
      return {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        message: this.isProduction
          ? 'Internal server error'
          : exception.message,
        error: this.isProduction ? 'Internal Server Error' : exception.name,
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
      error: 'Unknown Error',
    };
  }

  /**
   * Handle TypeORM QueryFailedError — map PG error codes to HTTP status
   */
  private handleQueryFailedError(exception: QueryFailedError): {
    status: number;
    message: string;
    error: string;
  } {
    const pgError = exception as any;
    const code = pgError.code || pgError.driverError?.code;

    switch (code) {
      // 23505: unique_violation
      case '23505': {
        const detail = pgError.detail || pgError.driverError?.detail || '';
        const field = this.extractFieldFromPgDetail(detail);
        return {
          status: HttpStatus.CONFLICT,
          message: field
            ? `Dữ liệu đã tồn tại: ${field}`
            : 'Dữ liệu đã tồn tại',
          error: 'Conflict',
        };
      }

      // 23503: foreign_key_violation
      case '23503':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Dữ liệu tham chiếu không hợp lệ',
          error: 'Bad Request',
        };

      // 23502: not_null_violation
      case '23502': {
        const column =
          pgError.column || pgError.driverError?.column || 'unknown';
        return {
          status: HttpStatus.BAD_REQUEST,
          message: this.isProduction
            ? 'Thiếu trường bắt buộc'
            : `Missing required field: ${column}`,
          error: 'Bad Request',
        };
      }

      // 23514: check_violation
      case '23514':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Dữ liệu không hợp lệ',
          error: 'Bad Request',
        };

      // 22001: string_data_right_truncation (value too long)
      case '22001':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Dữ liệu vượt quá độ dài cho phép',
          error: 'Bad Request',
        };

      // 42P01: undefined_table
      case '42P01':
        this.logger.error(`Table not found: ${exception.message}`);
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Internal server error',
          error: 'Internal Server Error',
        };

      default:
        this.logger.error(
          `Unhandled DB error [code=${code}]: ${exception.message}`,
          (exception as Error).stack,
        );
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          message: this.isProduction
            ? 'Internal server error'
            : exception.message,
          error: 'Database Error',
        };
    }
  }

  /**
   * Extract field name from PG detail message
   * e.g. "Key (email)=(test@test.com) already exists." → "email"
   */
  private extractFieldFromPgDetail(detail: string): string | null {
    const match = detail.match(/Key \(([^)]+)\)/);
    return match ? match[1] : null;
  }
}
