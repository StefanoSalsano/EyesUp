import { useTranslation } from 'react-i18next';
import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import { DiagnosticTypeForm } from '@fe/app/components/form/DiagnosticTypeForm';
import { ItemsIcon } from '@fe/app/icons';
import { useNavigate } from 'react-router-dom';

export function DiagnosticTypeCreate() {
  const { t } = useTranslation(['common', 'diagnosticTypes']);
  const navigate = useNavigate();

  return (
    <>
      <PageMeta title="EyesUP" description={t('diagnosticTypes:createTitle')} />
      <PageBreadcrumb pageTitle={t('diagnosticTypes:createTitle')} onBack={() => navigate(-1)} />
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        <div className="border-b border-gray-100 p-5 lg:p-6 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 dark:bg-brand-500/10">
              <ItemsIcon width="20" height="20" className="text-brand-600 dark:text-brand-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
                {t('diagnosticTypes:addLabel', 'Aggiungi Diagnosi')}
              </h3>
            </div>
          </div>
        </div>
        <div className="space-y-6 p-5 lg:p-6">
          <DiagnosticTypeForm mode="create" />
        </div>
      </div>
    </>
  );
}
