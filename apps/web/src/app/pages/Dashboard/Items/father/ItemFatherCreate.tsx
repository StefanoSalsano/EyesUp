import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import { useTranslation } from 'react-i18next';
import { ItemFatherForm } from '@fe/app/components/form/items/father/ItemFatherForm';

export function ItemFatherCreate() {
    const { t } = useTranslation();
    return (
        <div>
            <PageMeta title="EyesUP" description={t('items:page.add.father')} />
            <PageBreadcrumb pageTitle={t('items:page.add.father')} />
            <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
                <div className="border-b p-5 lg:p-6">
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
                        {t('items:page.itemData')}
                    </h3>
                </div>
                <div className="space-y-6">
                    <ItemFatherForm mode={'create'} />
                </div>
            </div>
        </div>
    );
}
