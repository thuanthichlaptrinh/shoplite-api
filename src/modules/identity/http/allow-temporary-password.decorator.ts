import { Reflector } from '@nestjs/core';

/** The few routes that work before a temporary password has been changed (USER-02). */
export const AllowTemporaryPassword = Reflector.createDecorator<void, true>({
  transform: () => true,
});
