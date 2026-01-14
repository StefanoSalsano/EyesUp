import { useNavigate, useParams } from 'react-router-dom';
import { mapPatientToForm, PatientForm } from '@fe/app/components/form/PatientForm';
import { useQuery } from '@tanstack/react-query';
import { getPatientByIdApi } from '@fe/app/api/patients.api';
import { useTranslation } from 'react-i18next';
import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import { ROUTES } from '@fe/app/routes/routes';

export function PatientEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();

  if (!id) navigate(ROUTES.PATIENTS);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['patient', id],
    queryFn: () => getPatientByIdApi(id!),
    enabled: !!id,
  });

  if (isLoading) return <div>{t('loading')}</div>;
  if (isError || !data) return <div>{t('patients:page.errorLoading')}</div>;

  return (
    <>
      <PageMeta title="EyesUP" description={t('patients:page.edit')} />
      <PageBreadcrumb pageTitle={t('patients:page.edit')} />
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        <div className="border-b p-5 lg:p-6">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            {t('patients:page.patientData')}
          </h3>
        </div>
        <div className="space-y-6 p-5 lg:p-6">
          <PatientForm mode={'edit'} initialData={mapPatientToForm(data)} formKey={id} />
        </div>
      </div>
    </>
  );
}
