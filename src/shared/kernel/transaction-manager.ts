/**
 * Port: lets a use case say "all of this or nothing" without knowing the database.
 * Every repository called inside `work` takes part in the same transaction.
 *
 * An abstract class rather than an interface, because Nest needs a runtime value to inject by.
 */
export abstract class TransactionManager {
  abstract run<T>(work: () => Promise<T>): Promise<T>;
}
