export interface Violation {
  /** Name of the field in the use case input, for example `parentId`. */
  field: string;
  rule: string;
  /** Key the client translates. */
  messageKey: string;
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

export class DuplicateException extends DomainException {
  readonly code = 'VALIDATION_FAILED';
  override readonly violations: readonly Violation[];

  constructor(field: string) {
    super(`${field} is already in use.`);
    this.violations = [{ field, rule: 'unique', messageKey: 'validation.unique' }];
  }
}

export class BusinessRuleException extends DomainException {
  readonly code = 'BUSINESS_RULE_CONFLICT';
  override readonly violations: readonly Violation[];

  constructor(field: string, rule: string, message: string) {
    super(message);
    this.violations = [{ field, rule, messageKey: `business.${rule}` }];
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
