import { ItemListForm } from '@fe/app/components/form/items/ItemListForm';
import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import { useTranslation } from 'react-i18next';
import { useLoaderData, useNavigate } from 'react-router-dom';
import { ItemTreeNodeDto } from '@eyesup/contracts';

export function ItemListEdit() {
  const { id, item } = useLoaderData() as { id: string; item: ItemTreeNodeDto };
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div>
      <PageMeta title="EyesUP" description={t('items:page.edit.list')} />
      <PageBreadcrumb pageTitle={t('items:page.edit.list')} onBack={() => navigate(-1)} />
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        <div className="border-b p-5 lg:p-6">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            {t('items:page.itemData')}
          </h3>
        </div>
        <div className="space-y-6 p-5">
          <ItemListForm mode={'edit'} itemId={id} initialData={item} />
        </div>
      </div>
    </div>
  );
}
