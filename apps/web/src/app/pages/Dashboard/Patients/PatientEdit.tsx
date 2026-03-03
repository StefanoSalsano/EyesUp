import { useLoaderData, useNavigate } from 'react-router-dom';
import { mapPatientToForm, PatientForm } from '@fe/app/components/form/PatientForm';
import { useTranslation } from 'react-i18next';
import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import { PatientResponseDto } from '@eyesup/contracts';

export function PatientEdit() {
  const { id, patient } = useLoaderData() as { id: string; patient: PatientResponseDto };
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <>
      <PageMeta title="EyesUP" description={t('patients:page.edit')} />

      <PageBreadcrumb pageTitle={t('patients:page.edit')} onBack={() => navigate(-1)} />
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        <div className="border-b p-5 lg:p-6">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            {t('patients:page.patientData')}
          </h3>
        </div>
        <div className="space-y-6 p-5 lg:p-6">
          <PatientForm mode="edit" initialData={mapPatientToForm(patient)} formKey={id} />
        </div>
      </div>
    </>
  );
}
