import { redirect } from 'react-router-dom';
import { ROUTES } from '@fe/app/router/routes';
import { queryClient } from '@fe/app/api/http/queryClient';
import { getPatientByIdApi } from '@fe/app/api/patients.api';
import { getVisitByIdApi } from '@fe/app/api/visits.api';

export async function visitLoader({ params }: { params: { patientId?: string; visitId?: string } }) {
  const patientId = params.patientId;
  const visitId = params.visitId;
  if (!patientId || !visitId) throw redirect(ROUTES.PATIENTS);

  const patient = await queryClient.ensureQueryData({
    queryKey: ['patient', patientId],
    queryFn: () => getPatientByIdApi(patientId),
  });

  const visit = await queryClient.ensureQueryData({
    queryKey: ['visit', visitId],
    queryFn: () => getVisitByIdApi(visitId),
  });

  return { patientId, visitId, patient, visit };
}
