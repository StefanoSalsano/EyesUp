
import { useTranslation } from 'react-i18next';
import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import { PatientForm } from '@fe/app/components/form/PatientForm';

export function PatientCreate () {
  const { t } = useTranslation();
  return (
    <>
      <PageMeta title="EyesUP" description={t('patients:page.add')} />
      <PageBreadcrumb pageTitle={t('patients:page.add')} />
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="border-b p-5 lg:p-6">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            {t('patients:page.patientData')}
          </h3>
        </div>
        <div className="space-y-6 p-5 lg:p-6">
          <PatientForm mode={'create'} />
        </div>
      </div>
    </>
  );
}
