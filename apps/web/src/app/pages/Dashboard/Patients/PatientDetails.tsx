import { useLoaderData, useNavigate, useSearchParams } from 'react-router-dom';
import { PatientResponseDto } from '@eyesup/contracts';
import Button from '../../../components/ui/button/Button';
import PageMeta from '../../../components/common/PageMeta';
import { PatientTimelineTab } from './Tabs/PatientTimelineTab';
import { PatientConsentsTab } from './Tabs/PatientConsentsTab';
import { PatientTherapeuticPlanTab } from './Tabs/PatientTherapeuticPlanTab';
import { useState } from 'react';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import { ListIcon, DocsIcon } from '../../../icons';
import { ROUTES } from '@fe/app/router/routes';
import Badge from '../../../components/ui/badge/Badge';
import { VisitEditor } from './VisitEditor';
import { useQueryClient, InfiniteData } from '@tanstack/react-query';
import { Pagination, VisitResponseDto, TreatmentResponseDto, DiagnosticActivityResponseDto } from '@eyesup/contracts';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { getLastVisitPersistentValuesApi, getLatestTemplateApi } from '@fe/app/api/visits.api';
import { Dropdown } from '@fe/app/components/ui/dropdown/Dropdown';
import { DropdownItem } from '@fe/app/components/ui/dropdown/DropdownItem';
import { TreatmentEditor } from './TreatmentEditor';
import { DiagnosticActivityEditor } from './DiagnosticActivityEditor';

// Flag per disabilitare il limite di una visita al giorno (utile per i test, da configurare nell'env)
const ALLOW_MULTIPLE_VISITS_PER_DAY = import.meta.env.VITE_ALLOW_MULTIPLE_VISITS === 'true';

export function PatientDetails() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as 'timeline' | 'consents' | 'plan';
  const [activeTab, setActiveTab] = useState<'timeline' | 'consents' | 'plan'>(
    (tabParam === 'timeline' || tabParam === 'consents' || tabParam === 'plan') ? tabParam : 'timeline'
  );
  const [isVisitEditorOpen, setIsVisitEditorOpen] = useState(false);
  const [persistentInitialValues, setPersistentInitialValues] = useState<
    Record<string, string | number | boolean>
  >({});
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isTreatmentModalOpen, setIsTreatmentModalOpen] = useState(false);
  const [editingTreatment, setEditingTreatment] = useState<TreatmentResponseDto | null>(null);
  const [isDiagnosticActivityModalOpen, setIsDiagnosticActivityModalOpen] = useState(false);
  const [editingDiagnosticActivity, setEditingDiagnosticActivity] = useState<DiagnosticActivityResponseDto | null>(null);
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const calculateAge = (birthDate: string) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const { patient } = useLoaderData() as { id: string; patient: PatientResponseDto };

  const handleAddVisitClick = async () => {
    const queries = queryClient.getQueriesData<InfiniteData<Pagination<VisitResponseDto>>>({
      queryKey: ['visits', patient.id],
    });

    let hasVisitToday = false;
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    for (const [, visitsData] of queries) {
      if (visitsData && visitsData.pages) {
        const found = visitsData.pages.some((page) =>
          page.data.some((visit) => visit.date.startsWith(todayStr)),
        );
        if (found) {
          hasVisitToday = true;
          break;
        }
      }
    }

    if (!ALLOW_MULTIPLE_VISITS_PER_DAY && hasVisitToday) {
      notifyHelper.error(
        t('error', 'Errore'),
        t(
          'patients:visit.duplicateError',
          'Non è possibile creare più di una visita per lo stesso paziente nello stesso giorno.',
        ),
      );
      return;
    }

    // Carica i valori persistenti dall'ultima visita del paziente
    const { id: latestTemplateId } = await getLatestTemplateApi();
    const persistent = await getLastVisitPersistentValuesApi(patient.id, latestTemplateId);
    setPersistentInitialValues(persistent);

    setIsVisitEditorOpen(true);
  };

  const handleEditTreatment = (treatment: TreatmentResponseDto) => {
    setEditingTreatment(treatment);
    setIsTreatmentModalOpen(true);
  };

  const handleCloseTreatmentModal = () => {
    setIsTreatmentModalOpen(false);
    setEditingTreatment(null);
  };

  const handleEditDiagnosticActivity = (activity: DiagnosticActivityResponseDto) => {
    setEditingDiagnosticActivity(activity);
    setIsDiagnosticActivityModalOpen(true);
  };

  const handleCloseDiagnosticActivityModal = () => {
    setIsDiagnosticActivityModalOpen(false);
    setEditingDiagnosticActivity(null);
  };

  // No loading/error handling needed inside component with loaders (usually)
  // unless we want to handle partial data, but here loader blocks.

  return (
    <>
      <PageMeta title="EyesUP" description={t('patients:page.details')} />

      {/* Header Section */}
      <div className="mb-6">
        <button
          onClick={() => navigate(-1)}
          className="mb-4 flex items-center gap-2 text-sm font-medium text-gray-500 transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          {t('patients:page.backTo')}
        </button>

        <div className="flex flex-col justify-between gap-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm md:flex-row md:items-center dark:border-gray-800 dark:bg-white/5">
          <div className="flex items-start gap-5">
            <div className="bg-brand-600 shadow-brand-500/20 flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl text-3xl font-bold text-white shadow-lg">
              {patient.surname[0]}
              {patient.name[0]}
            </div>
            <div className="flex flex-col gap-1">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {patient.surname} {patient.name}
                  </h1>
                  {patient.gender && (
                    <Badge
                      color={['m', 'male'].includes(patient.gender.toLowerCase()) ? 'info' : 'warning'}
                      variant="light"
                      size="sm"
                      className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase"
                    >
                      {t(`forms:patients.gender.options.${patient.gender.toLowerCase()}`, patient.gender)}
                    </Badge>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    {new Date(patient.birthDate).toLocaleDateString()}
                  </p>
                  <span className="h-1 w-1 rounded-full bg-gray-300 dark:bg-gray-600"></span>
                  <Badge
                    color="light"
                    variant="light"
                    size="sm"
                    className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase"
                  >
                    {calculateAge(patient.birthDate)} {t('years_old', 'anni')}
                  </Badge>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600 dark:text-gray-300">
                {patient.fiscalCode && (
                  <div className="flex items-center gap-2">
                    <svg
                      className="h-4 w-4 text-gray-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                      />
                    </svg>
                    <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {patient.fiscalCode}
                    </code>
                  </div>
                )}

                {patient.email && (
                  <div className="flex items-center gap-2">
                    <svg
                      className="h-4 w-4 text-gray-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                    <span>{patient.email}</span>
                  </div>
                )}

                {patient.phoneMain && (
                  <div className="flex items-center gap-2">
                    <svg
                      className="h-4 w-4 text-gray-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      />
                    </svg>
                    <span>{patient.phoneMain}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            {/* Quick Actions Placeholder */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`${ROUTES.PATIENTS}/edit/${patient.id}`)}
            >
              {t('patients:page.edit')}
            </Button>

            <div className="relative">
              <Button
                variant="primary"
                size="sm"
                className="dropdown-toggle"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              >
                {t('patients:page.clinicalActions')}
                <svg
                  className={classNames('ml-2 h-4 w-4 transition-transform', {
                    'rotate-180': isDropdownOpen,
                  })}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </Button>

              <Dropdown isOpen={isDropdownOpen} onClose={() => setIsDropdownOpen(false)} className="w-48">
                <DropdownItem
                  className={'capitalize'}
                  onClick={() => {
                    setIsDropdownOpen(false);
                    handleAddVisitClick();
                  }}
                >
                  {t('patients:page.newVisit')}
                </DropdownItem>
                <DropdownItem
                  className={'capitalize'}
                  onClick={() => {
                    setIsDropdownOpen(false);
                    navigate(`${ROUTES.CALENDAR_NEW_PLAN}?patientId=${patient.id}`);
                  }}
                >
                  {t('patients:page.newTherapeuticPlan', 'Nuovo Piano Terapeutico')}
                </DropdownItem>
                <DropdownItem
                  onClick={() => {
                    setIsDropdownOpen(false);
                    setIsTreatmentModalOpen(true);
                  }}
                >
                  {t('patients:page.recordTreatment')}
                </DropdownItem>
                <DropdownItem
                  className={'capitalize'}
                  onClick={() => {
                    setIsDropdownOpen(false);
                    setIsDiagnosticActivityModalOpen(true);
                  }}
                >
                  {t('patients:page.newDiagnosticActivity', 'Crea Attività Diagnostica')}
                </DropdownItem>
              </Dropdown>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="mb-6 border-b border-gray-200 dark:border-gray-800">
        <div className="flex gap-6">
          <button
            onClick={() => setActiveTab('timeline')}
            className={classNames(
              'flex items-center gap-2 border-b-2 px-3.5 py-3 text-sm font-bold transition-all',
              activeTab === 'timeline'
                ? 'border-brand-600 text-brand-600 dark:text-brand-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200',
            )}
          >
            <ListIcon className={'text-[20px]'} />
            {t('common:calendar.patientJourney')}
          </button>
          <button
            onClick={() => setActiveTab('consents')}
            className={classNames(
              'flex items-center gap-2 border-b-2 px-3.5 py-3 text-sm font-bold transition-all',
              activeTab === 'consents'
                ? 'border-brand-600 text-brand-600 dark:text-brand-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200',
            )}
          >
            <DocsIcon className="text-[20px]" />
            {t('patients:consents.tabLabel')}
          </button>
          <button
            onClick={() => setActiveTab('plan')}
            className={classNames(
              'flex items-center gap-2 border-b-2 px-3.5 py-3 text-sm font-bold transition-all',
              activeTab === 'plan'
                ? 'border-brand-600 text-brand-600 dark:text-brand-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200',
            )}
          >
            <svg className="h-5 w-5 text-[20px]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            {t('patients:plan.tabLabel', 'Piano Terapeutico')}
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="min-h-[400px]">
        {activeTab === 'timeline' && (
          <PatientTimelineTab
            patientId={patient.id}
            onEditTreatment={handleEditTreatment}
            onEditDiagnosis={handleEditDiagnosticActivity}
          />
        )}

        {activeTab === 'consents' && <PatientConsentsTab patientId={Number(patient.id)} />}

        {activeTab === 'plan' && (
          <PatientTherapeuticPlanTab
            patientId={Number(patient.id)}
            patientName={patient.name}
            patientSurname={patient.surname}
            fiscalCode={patient.fiscalCode ?? undefined}
          />
        )}
      </div>

      <VisitEditor
        isOpen={isVisitEditorOpen}
        onClose={() => setIsVisitEditorOpen(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['visits', patient.id] });
        }}
        patientId={patient.id}
        initialValues={persistentInitialValues}
        status="draft"
      />

      <TreatmentEditor
        isOpen={isTreatmentModalOpen}
        onClose={handleCloseTreatmentModal}
        patientId={Number(patient.id)}
        treatmentId={editingTreatment?.id?.toString()}
        initialData={
          editingTreatment
            ? {
                date: new Date(editingTreatment.date || editingTreatment.createdAt),
                eye: editingTreatment.eye,
                typeId: editingTreatment.typeId,
                drugId: editingTreatment.drugId?.toString() ?? null,
                surgeon: editingTreatment.surgeon || '',
                untreated: editingTreatment.untreated || false,
                missing: editingTreatment.missing || false,
                lot: editingTreatment.lot || '',
                expirationDate: editingTreatment.expirationDate
                  ? new Date(editingTreatment.expirationDate)
                  : null,
                complications: editingTreatment.complications || '',
                notes: editingTreatment.notes || '',
                // Snapshot e stati di eliminazione
                typeDeleted: editingTreatment.typeDeleted ?? undefined,
                treatmentTypeName: editingTreatment.treatmentTypeName ?? undefined,
                drugDeleted: editingTreatment.drugDeleted ?? undefined,
                drugName: editingTreatment.drugName ?? undefined,
              }
            : undefined
        }
      />
      <DiagnosticActivityEditor
        isOpen={isDiagnosticActivityModalOpen}
        onClose={handleCloseDiagnosticActivityModal}
        patientId={Number(patient.id)}
        activityId={editingDiagnosticActivity?.id?.toString()}
        initialData={
          editingDiagnosticActivity
            ? {
                date: new Date(editingDiagnosticActivity.date || editingDiagnosticActivity.createdAt),
                eye: editingDiagnosticActivity.eye,
                typeId: editingDiagnosticActivity.typeId,
                operator: editingDiagnosticActivity.operator || '',
                report: editingDiagnosticActivity.report || '',
                typeDeleted: editingDiagnosticActivity.typeDeleted ?? undefined,
                diagnosticTypeName: editingDiagnosticActivity.diagnosticTypeName ?? undefined,
              }
            : undefined
        }
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['diagnostic-activities', Number(patient.id)] });
        }}
      />
    </>
  );
}
