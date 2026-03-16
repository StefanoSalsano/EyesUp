import { useTranslation } from 'react-i18next';
import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import { DrugForm } from '@fe/app/components/form/DrugForm';
import { PillIcon } from '@fe/app/icons';

export function DrugCreate() {
    const { t } = useTranslation();
    return (
        <>
            <PageMeta title="EyesUP" description={t('drugs:page.add')} />
            <PageBreadcrumb pageTitle={t('drugs:page.add')} />
            <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
                <div className="border-b border-gray-100 p-5 lg:p-6 dark:border-gray-800">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-500/10">
                            <PillIcon width="20" height="20" className="text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">{t('drugs:add.title')}</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{t('drugs:page.mainData')}</p>
                        </div>
                    </div>
                </div>
                <div className="space-y-6 p-5 lg:p-6">
                    <DrugForm mode="create" />
                </div>
            </div>
        </>
    );
}
