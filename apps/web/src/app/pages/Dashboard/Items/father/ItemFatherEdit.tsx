import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import { useTranslation } from 'react-i18next';
import { ItemFatherForm } from '@fe/app/components/form/items/father/ItemFatherForm';
import { useLoaderData } from 'react-router-dom';
import { ItemTreeNodeDto } from '@eyesup/contracts';

export function ItemFatherEdit() {
    const { id, item } = useLoaderData() as { id: string; item: ItemTreeNodeDto };
    const { t } = useTranslation();

    return (
        <div>
            <PageMeta title="EyesUP" description={t('items:page.edit.father')} />
            <PageBreadcrumb pageTitle={t('items:page.edit.father')} />
            <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
                <div className="border-b p-5 lg:p-6">
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
                        {t('items:page.itemData')}
                    </h3>
                </div>
                <div className="space-y-6">
                    <ItemFatherForm mode={'edit'} itemId={id} initialData={item} />
                </div>
            </div>
        </div>
    );
}
