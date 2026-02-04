import { redirect } from 'react-router-dom';
import { ROUTES } from '@fe/app/router/routes';
import { queryClient } from '@fe/app/api/http/queryClient';
import { getItemByIdApi } from '@fe/app/api/items.api';

export async function itemEditLoader({ params }: { params: { id?: string } }) {
  const id: string | undefined = params.id;
  if (!id) throw redirect(ROUTES.ITEMS);

  const item = await queryClient.ensureQueryData({
    queryKey: ['itemDef', id],
    queryFn: () => getItemByIdApi(id),
  });

  return { id, item };
}
