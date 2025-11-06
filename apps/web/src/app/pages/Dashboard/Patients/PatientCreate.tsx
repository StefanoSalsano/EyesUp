import { PatientForm } from '../../../components/form/PatientForm';
import PageMeta from '../../../components/common/PageMeta';
import PageBreadcrumb from '../../../components/common/PageBreadCrumb';

export function PatientCreate () {
  return (
    <>
      <PageMeta title="EyesUP" description="Aggiungi paziente" />
      <PageBreadcrumb pageTitle="Aggiungi Paziente" />
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="border-b p-5 lg:p-6">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Dati Paziente</h3>
        </div>
        <div className="p-5 lg:p-6 space-y-6">
          <PatientForm mode={'create'} />
        </div>
      </div>
    </>
  );
}
