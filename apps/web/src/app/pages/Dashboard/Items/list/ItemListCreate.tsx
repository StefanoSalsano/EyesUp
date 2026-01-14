import { ItemListForm } from '@fe/app/components/form/ItemListForm';
import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import { useTranslation } from 'react-i18next';

export function ItemListCreate () {
  const { t } = useTranslation();
  return (
    <div>
      <PageMeta title="EyesUP" description={t('items:page.itemList.add')} />
      <PageBreadcrumb pageTitle={t('items:page.itemList.add')} />
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        <div className="border-b p-5 lg:p-6">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            {t('items:page.itemList.new')}
          </h3>
        </div>
        <div className="space-y-6 p-5 lg:p-6">
          <ItemListForm mode={'create'} />
        </div>
      </div>
    </div>
  );
}
