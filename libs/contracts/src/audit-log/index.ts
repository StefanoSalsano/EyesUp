export enum AuditLogAction {
  CREATE = 'create',
  UPDATE = 'edit',
  DELETE = 'delete',
  CLOSE = 'close',
}

export interface AuditLogResponseDto {
  id: number;
  userId: number;
  user: {
    name: string | null;
    surname: string | null;
    role: string;
  };
  entityType: 'patient' | 'visit' | 'treatment';
  entityId: number;
  action: string;
  createdAt: Date;
}
