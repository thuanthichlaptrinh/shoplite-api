import type { Violation } from '../kernel/domain-exception.js';

/** One entry of `error.details`. */
export interface ErrorDetail {
  field: string;
  rule: string;
  message_key: string;
  params: Record<string, unknown>;
}

export function toErrorDetail({ field, rule, messageKey, params }: Violation): ErrorDetail {
  return {
    field: field.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`),
    rule,
    message_key: messageKey,
    params: params ?? {},
  };
}
