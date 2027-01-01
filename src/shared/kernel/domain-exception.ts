export interface Violation {
  /** Name of the field in the use case input, for example `parentId`. */
  field: string;
  rule: string;
  /** Key the client translates. */
  messageKey: string;
  /** Numbers or names the translated text needs. */
  params?: Record<string, unknown>;
}

/** Base of every business error. It says what went wrong, not how HTTP reports it. */
export abstract class DomainException extends Error {
  abstract readonly code: string;
  readonly violations: readonly Violation[] = [];
}

export class ResourceNotFoundException extends DomainException {
  readonly code = 'NOT_FOUND';

  constructor(resource: string) {
    super(`${resource} not found.`);
  }
}

/** Nobody is signed in, or the proof is wrong. */
export class AuthenticationException extends DomainException {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

/** It is clear who asks, and they may not do this. */
export class AccessDeniedException extends DomainException {
  constructor(
    message = 'You are not allowed to do this.',
    readonly code: string = 'FORBIDDEN',
  ) {
    super(message);
  }
}

/** A value that only the use case can tell is wrong. */
export class InvalidFieldException extends DomainException {
  readonly code = 'VALIDATION_FAILED';
  override readonly violations: readonly Violation[];

  constructor(field: string, rule: string, message: string) {
    super(message);
    this.violations = [{ field, rule, messageKey: `validation.${rule}` }];
  }
}

export class DuplicateException extends InvalidFieldException {
  constructor(field: string) {
    super(field, 'unique', `${field} is already in use.`);
  }
}

export class BusinessRuleException extends DomainException {
  readonly code = 'BUSINESS_RULE_CONFLICT';
  override readonly violations: readonly Violation[];

  constructor(field: string, rule: string, message: string, params: Record<string, unknown> = {}) {
    super(message);
    this.violations = [{ field, rule, messageKey: `business.${rule}`, params }];
  }
}

export class OptimisticLockException extends DomainException {
  readonly code = 'DB_OPTIMISTIC_LOCK_FAILED';
  override readonly violations: readonly Violation[] = [
    { field: 'lockVersion', rule: 'optimistic_lock', messageKey: 'optimistic_lock' },
  ];

  constructor() {
    super('The record was changed by someone else. Reload and try again.');
  }
}
