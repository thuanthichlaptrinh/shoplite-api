export interface AuditEntry {
  actorId: number;
  /** For example `user.locked`. */
  action: string;
  targetType: 'user' | 'role';
  targetId: number;
  reason?: string;
  /** Never put a password or a token in here. */
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
}

export interface AuditRecord {
  action: string;
  actorName: string;
  reason: string | null;
  createdAt: Date;
}

/** Port. Entries join the open transaction, so there is no change without its entry (USER-09). */
export abstract class AuditLog {
  abstract record(entry: AuditEntry): Promise<void>;
  /** Newest first. */
  abstract recentOf(targetType: AuditEntry['targetType'], targetId: number): Promise<AuditRecord[]>;
}
