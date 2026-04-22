export enum AuditLogAction {
  CREATE = 'create',
  UPDATE = 'edit',
  DELETE = 'delete',
  CLOSE = 'close',
  CONVERT = 'convert',
}

export interface AuditLogResponseDto {
  id: number;
  userId: number;
  user: {
    name: string | null;
    surname: string | null;
    role: string;
  };
  entityType: 'patient' | 'visit' | 'treatment' | 'appointment';
  entityId: number;
  action: string;
  createdAt: Date;
}
