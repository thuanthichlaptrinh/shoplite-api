import { Reflector } from '@nestjs/core';

/** Every route needs a signed-in user, except the ones that carry `@Public()`. */
export const Public = Reflector.createDecorator<void, true>({ transform: () => true });
