import { redirect } from 'react-router-dom';
import { ROUTES } from '@fe/app/router/routes';
import { queryClient } from '@fe/app/api/http/queryClient';
import { getPatientByIdApi } from '@fe/app/api/patients.api';

export async function patientEditLoader({ params }: { params: { id?: string } }) {
  const id = params.id;
  if (!id) throw redirect(ROUTES.PATIENTS);

  const patient = await queryClient.ensureQueryData({
    queryKey: ['patient', id],
    queryFn: () => getPatientByIdApi(id),
  });

  return { id, patient };
}
