export enum AuditLogAction {
  CREATE_PATIENT = 'nuovo paziente',
  UPDATE_PATIENT = 'modifica paziente',
  DELETE_PATIENT = 'cancellazione paziente', // "cancellazione" was requested for patient
  CREATE_VISIT = 'nuova visita',
  UPDATE_VISIT = 'modifica visita',
  CLOSE_VISIT = 'chiusura visita',
  DELETE_VISIT = 'cancellazione visita',
}

export interface AuditLogResponseDto {
  id: number;
  userId: number;
  user: {
    name: string | null;
    surname: string | null;
  };
  entityType: 'patient' | 'visit';
  entityId: number;
  action: string;
  createdAt: Date;
}
