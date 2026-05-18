import { useTranslation } from 'react-i18next';
import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import { DiagnosticTypeForm } from '@fe/app/components/form/DiagnosticTypeForm';
import { ItemsIcon } from '@fe/app/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { useDiagnosticTypeDetail } from '@fe/app/hooks/useDiagnosticTypes';
import { SkeletonList } from '@fe/app/helpers/ui/SkeletonList';

export function DiagnosticTypeEdit() {
  const { t } = useTranslation(['common', 'diagnosticTypes']);
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, error } = useDiagnosticTypeDetail(id);

  if (isLoading) {
    return (
      <div className="p-10">
        <SkeletonList />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-lg p-20 text-center text-sm text-gray-500 italic">
        {t('common:error')}
      </div>
    );
  }

  return (
    <>
      <PageMeta title="EyesUP" description={t('diagnosticTypes:editTitle')} />
      <PageBreadcrumb pageTitle={t('diagnosticTypes:editTitle')} onBack={() => navigate(-1)} />
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        <div className="border-b border-gray-100 p-5 lg:p-6 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 dark:bg-brand-500/10">
              <ItemsIcon width="20" height="20" className="text-brand-600 dark:text-brand-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
                {t('diagnosticTypes:editTitle', 'Modifica Diagnosi')}
              </h3>
            </div>
          </div>
        </div>
        <div className="space-y-6 p-5 lg:p-6">
          <DiagnosticTypeForm mode="edit" initialData={data} />
        </div>
      </div>
    </>
  );
}
