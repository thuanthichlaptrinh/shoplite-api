import {
  UnprocessableEntityException,
  type ValidationError,
  type ValidationPipeOptions,
} from '@nestjs/common';
import type { ErrorDetail } from './error-detail.js';

/** class-validator constraint name -> public rule token. Anything else is reported as `invalid`. */
const RULES: Record<string, string> = {
  isDefined: 'required',
  isNotEmpty: 'required',
  isInt: 'integer',
  isString: 'string',
  isArray: 'array',
  isEmail: 'email',
  min: 'min',
  max: 'max',
  minLength: 'min_length',
  maxLength: 'max_length',
  arrayMinSize: 'required',
  arrayMaxSize: 'max_items',
  arrayUnique: 'unique',
  matches: 'format',
  isIn: 'in',
  whitelistValidation: 'unknown_field',
};

// When several constraints fail on one field, the earliest in this order is the useful one.
const PRIORITY = Object.keys(RULES);

export class ValidationFailedException extends UnprocessableEntityException {
  constructor(readonly details: ErrorDetail[]) {
    super('Invalid request parameters.');
  }
}

export function toErrorDetails(errors: ValidationError[], parent = ''): ErrorDetail[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : error.property;
    const nested = toErrorDetails(error.children ?? [], field);
    const failed = Object.keys(error.constraints ?? {});
    if (failed.length === 0) {
      return nested;
    }

    const constraint = PRIORITY.find((name) => failed.includes(name));
    const rule = constraint ? RULES[constraint]! : 'invalid';
    return [{ field, rule, message_key: `validation.${rule}`, params: {} }, ...nested];
  });
}

/** Options of Nest's own ValidationPipe. */
export const VALIDATION_OPTIONS: ValidationPipeOptions = {
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
  exceptionFactory: (errors) => new ValidationFailedException(toErrorDetails(errors)),
};
