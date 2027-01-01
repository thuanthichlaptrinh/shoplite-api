import { Prisma } from '../../generated/prisma/client.js';

/** Give the name of the index when a table has more than one. */
export function isUniqueViolation(error: unknown, index?: string): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
    return false;
  }
  return index === undefined || indexOf(error) === index;
}

function indexOf({ meta }: Prisma.PrismaClientKnownRequestError): string | undefined {
  const failure = meta?.driverAdapterError as
    { cause?: { constraint?: { index?: string } } } | undefined;
  return failure?.cause?.constraint?.index;
}
