import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import { useTranslation } from 'react-i18next';
import ItemsTables from '@fe/app/components/tables/ItemsTable/ItemsTables';
import { SkeletonList } from '@fe/app/helpers/ui/SkeletonList';
import { useItemTree } from '@fe/app/hooks/useItemTree';
import Button from '@fe/app/components/ui/button/Button';

export function ItemsList() {
  const { data, error, isLoading, refetch } = useItemTree(1);

  const { t } = useTranslation();

  if (isLoading) {
    return (
      <div className="p-6">
        <h1 className="mb-4 text-xl font-semibold">{t('items:page.label')}</h1>
        <SkeletonList />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <h1 className="mb-2 text-xl font-semibold">{t('items:page.label')}</h1>
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="font-medium text-red-700">{t('error')}</p>
          <p className="mt-1 text-sm text-red-700/80">{String(error.message ?? t('error'))}</p>
          <button
            onClick={() => refetch()}
            className="mt-3 inline-flex items-center rounded-md border px-3 py-1.5 text-sm hover:bg-red-100"
          >
            {t('retry')}
          </button>
        </div>
      </div>
    );
  }

  if (!data || !data.items.length) {
    return (
      <div className="p-6">
        <h1 className="mb-2 text-xl font-semibold">{t('items:page.label')}</h1>
        <p className="font-medium">{t('items:page.empty')}</p>
      </div>
    );
  }

  return (
    <>
      <PageMeta title="EyesUP" description={t('items:page.list')} />
      <PageBreadcrumb pageTitle={t('items:page.label')} />
      <div className="space-y-6">
        <Button className={'self-end'} variant="primary" onClick={() => {/* Empty */}}>
          {t('items:page.addCta')}
        </Button>
        <ItemsTables items={data.items} />
      </div>
    </>
  );
}
