import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import { useTranslation } from 'react-i18next';
import { ItemPickerForm } from '@fe/app/components/form/items/picker/ItemPickerForm';
import { useLoaderData, useNavigate } from 'react-router-dom';
import { ItemTreeNodeDto } from '@eyesup/contracts';

export function ItemPickerEdit() {
  const { id, item } = useLoaderData() as { id: string; item: ItemTreeNodeDto };
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div>
      <PageMeta title="EyesUP" description={t('items:page.edit.picker')} />
      <PageBreadcrumb pageTitle={t('items:page.edit.picker')} onBack={() => navigate(-1)} />
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        <div className="border-b p-5 lg:p-6">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            {t('items:page.itemData')}
          </h3>
        </div>
        <div className="space-y-6">
          <ItemPickerForm mode={'edit'} itemId={id} initialData={item} />
        </div>
      </div>
    </div>
  );
}
