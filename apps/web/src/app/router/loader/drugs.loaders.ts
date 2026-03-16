import { redirect } from 'react-router-dom';
import { ROUTES } from '@fe/app/router/routes';
import { queryClient } from '@fe/app/api/http/queryClient';
import { getDrugByIdApi } from '@fe/app/api/drugs.api';

export async function drugLoader({ params }: { params: { id?: string } }) {
    const id = params.id;
    if (!id) throw redirect(ROUTES.DRUGS);

    const drug = await queryClient.ensureQueryData({
        queryKey: ['drug', id],
        queryFn: () => getDrugByIdApi(id),
    });

    return { id, drug };
}
