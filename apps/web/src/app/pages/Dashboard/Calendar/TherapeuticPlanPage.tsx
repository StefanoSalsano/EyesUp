import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { EyeSide } from '@eyesup/contracts';
import type { AppointmentResponseDto } from '@eyesup/contracts';
import { useCalendarQuery } from '@fe/app/hooks/useCalendar';
import { useCreateBulkAppointmentsMutation } from '@fe/app/hooks/useAppointments';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { ROUTES } from '@fe/app/router/routes';
import { usePatients } from '@fe/app/hooks/usePatients';
import PageMeta from '@fe/app/components/common/PageMeta';
import { EyeCalendar } from './EyeCalendar';
import { TherapeuticPlanList } from './TherapeuticPlanList';
import type { PlannedAppointment } from './therapeuticPlanPdf';
import { generateTherapeuticPlanPdf } from './therapeuticPlanPdf';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';

// ── Patient selector (inline, same as wizard) ────────────────────────────────
interface PatientSelectorProps {
  value: number | null;
  initialName?: string | null;
  onChange: (id: number, name: string, surname: string, fiscalCode?: string) => void;
}

const PatientSelector: React.FC<PatientSelectorProps> = ({ value, initialName, onChange }) => {
  const { t } = useTranslation(['therapeuticPlan', 'common']);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const { data, isLoading } = usePatients({ search: debouncedSearch });
  const patients = data?.pages.flatMap((p) => p.data) || [];
  const selectedPatient = patients.find((p) => p.id === value);
  const displayValue = (!isOpen && (selectedPatient ? `${selectedPatient.name} ${selectedPatient.surname}` : initialName)) || searchTerm;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative w-full max-w-sm" ref={wrapperRef}>
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center">
          <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </div>
        <input
          type="text"
          className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          placeholder={t('common:calendar.wizard.searchPatient')}
          value={displayValue || ''}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
          }}
        />
        {value && (
          <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
            <div className="h-2 w-2 rounded-full bg-green-500" />
          </div>
        )}
      </div>
      {isOpen && (
        <div className="absolute z-50 mt-1.5 max-h-56 w-full overflow-auto rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-800">
          {isLoading && (
            <div className="p-3 text-sm text-gray-400">{t('common:loading')}</div>
          )}
          {!isLoading && patients.length === 0 && (
            <div className="p-3 text-sm text-gray-400">{t('common:calendar.wizard.noPatientFound')}</div>
          )}
          {!isLoading && patients.map((p) => (
            <button
              key={p.id}
              className="flex w-full flex-col px-4 py-2.5 text-left transition-colors hover:bg-brand-50 dark:hover:bg-brand-900/20"
              onClick={() => {
                onChange(p.id, p.name, p.surname, p.fiscalCode ?? undefined);
                setSearchTerm('');
                setIsOpen(false);
              }}
            >
              <span className="text-sm font-semibold text-gray-900 dark:text-white">
                {p.name} {p.surname}
              </span>
              <span className="text-xs text-gray-400">{p.fiscalCode || t('therapeuticPlanPage.cfNotAvailable')}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ── Main Page ────────────────────────────────────────────────────────────────
export const TherapeuticPlanPage: React.FC = () => {
  const { t } = useTranslation(['therapeuticPlan', 'common']);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const preselectedPatientId = searchParams.get('patientId')
    ? Number(searchParams.get('patientId'))
    : null;

  const [patientId, setPatientId] = useState<number | null>(preselectedPatientId);
  const [patientName, setPatientName] = useState<string>('');
  const [patientSurname, setPatientSurname] = useState<string>('');
  const [patientFiscalCode, setPatientFiscalCode] = useState<string | undefined>(undefined);

  const [odMonth, setOdMonth] = useState(new Date());
  const [osMonth, setOsMonth] = useState(new Date());

  const [plannedAppointments, setPlannedAppointments] = useState<PlannedAppointment[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // For triggering external day-form open in EyeCalendar from list panel
  const [odExternalDay, setOdExternalDay] = useState<string | null>(null);
  const [osExternalDay, setOsExternalDay] = useState<string | null>(null);

  const bulkMutation = useCreateBulkAppointmentsMutation();

  // Compute a wide date range covering both visible months + 12 months ahead
  const dateRange = useMemo(() => {
    const allMonths = [odMonth, osMonth];
    const earliest = new Date(Math.min(...allMonths.map((d) => d.getTime())));
    const latest = new Date(Math.max(...allMonths.map((d) => d.getTime())));
    const from = new Date(earliest.getFullYear(), earliest.getMonth(), 1)
      .toISOString()
      .split('T')[0];
    const to = new Date(latest.getFullYear(), latest.getMonth() + 1, 0)
      .toISOString()
      .split('T')[0];
    return { from, to };
  }, [odMonth, osMonth]);

  const { data: calendarData } = useCalendarQuery(dateRange.from, dateRange.to);
  const existingAppointments: AppointmentResponseDto[] = calendarData?.appointments || [];

  const handleAddAppointment = useCallback((appt: PlannedAppointment) => {
    setPlannedAppointments((prev) => [...prev, appt]);
  }, []);

  const handleEditAppointment = useCallback((appt: PlannedAppointment) => {
    setPlannedAppointments((prev) =>
      prev.map((a) => (a.localId === appt.localId ? appt : a)),
    );
  }, []);

  const handleRemoveAppointment = useCallback((localId: string) => {
    setPlannedAppointments((prev) => prev.filter((a) => a.localId !== localId));
  }, []);

  const handleSave = async (andPrint = false) => {
    if (!patientId || plannedAppointments.length === 0) return;
    setIsSaving(true);

    const dtos = plannedAppointments.map(({ localId, typeLabel, drugLabel, ...rest }) => rest);

    bulkMutation.mutate(dtos, {
      onSuccess: (result) => {
        setIsSaving(false);
        if (result.failures.length > 0) {
          notifyHelper.warning(
            t('therapeuticPlanPage.notifications.saveWithWarnings'),
            t('therapeuticPlanPage.notifications.createdAndFailed', { createdCount: result.created.length, failedCount: result.failures.length }),
          );
        } else {
          notifyHelper.success(
            t('therapeuticPlanPage.notifications.planSaved'),
            t('therapeuticPlanPage.notifications.createdSuccess', { count: result.created.length }),
          );
        }
        if (andPrint) {
          generateTherapeuticPlanPdf({
            patientName,
            patientSurname,
            fiscalCode: patientFiscalCode,
            appointments: plannedAppointments,
          });
        }
        navigate(ROUTES.CALENDAR);
      },
      onError: () => {
        setIsSaving(false);
        notifyHelper.error(
          t('therapeuticPlanPage.notifications.error'),
          t('therapeuticPlanPage.notifications.saveError'),
        );
      },
    });
  };

  const canSave = !!patientId && plannedAppointments.length > 0 && !isSaving;

  return (
    <>
      <PageMeta title={t('therapeuticPlanPage.title')} description={t('therapeuticPlanPage.description')} />
      <PageBreadcrumb pageTitle={t('therapeuticPlanPage.title')} onBack={() => navigate(-1)} />

      <div className="mx-auto max-w-screen-2xl space-y-6 pb-12">
        {/* ── Page Header ── */}
        {/*<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">*/}
        {/*  <div className="flex items-center gap-3">*/}
        {/*    <button*/}
        {/*      onClick={() => navigate(ROUTES.CALENDAR)}*/}
        {/*      className="flex items-center gap-1.5 rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"*/}
        {/*    >*/}
        {/*      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">*/}
        {/*        <path*/}
        {/*          strokeLinecap="round"*/}
        {/*          strokeLinejoin="round"*/}
        {/*          strokeWidth={2}*/}
        {/*          d="M19 12H5M12 19l-7-7 7-7"*/}
        {/*        />*/}
        {/*      </svg>*/}
        {/*    </button>*/}
        {/*    <div>*/}
        {/*      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">*/}
        {/*        {t('therapeuticPlanPage.headerTitle')}*/}
        {/*      </h1>*/}
        {/*      <p className="text-sm text-gray-500 dark:text-gray-400">*/}
        {/*        {t('therapeuticPlanPage.headerDescription')}*/}
        {/*      </p>*/}
        {/*    </div>*/}
        {/*  </div>*/}

        {/*  /!* Actions *!/*/}
        {/*  <div className="flex items-center gap-2">*/}
        {/*    <button*/}
        {/*      onClick={() => navigate(ROUTES.CALENDAR)}*/}
        {/*      className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"*/}
        {/*    >*/}
        {/*      {t('common:cancel')}*/}
        {/*    </button>*/}
        {/*    <button*/}
        {/*      disabled={!canSave}*/}
        {/*      onClick={() => handleSave(false)}*/}
        {/*      className="bg-brand-500 shadow-brand-500/20 hover:bg-brand-600 flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-lg transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"*/}
        {/*    >*/}
        {/*      {isSaving ? (*/}
        {/*        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />*/}
        {/*      ) : (*/}
        {/*        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">*/}
        {/*          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />*/}
        {/*        </svg>*/}
        {/*      )}*/}
        {/*      {t('therapeuticPlanPage.savePlan')}*/}
        {/*      {plannedAppointments.length > 0 && (*/}
        {/*        <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-xs">*/}
        {/*          {plannedAppointments.length}*/}
        {/*        </span>*/}
        {/*      )}*/}
        {/*    </button>*/}
        {/*    <button*/}
        {/*      disabled={!canSave}*/}
        {/*      onClick={() => handleSave(true)}*/}
        {/*      className="flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-600 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"*/}
        {/*    >*/}
        {/*      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">*/}
        {/*        <path*/}
        {/*          strokeLinecap="round"*/}
        {/*          strokeLinejoin="round"*/}
        {/*          strokeWidth={2}*/}
        {/*          d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"*/}
        {/*        />*/}
        {/*      </svg>*/}
        {/*      {t('therapeuticPlanPage.saveAndPrint')}*/}
        {/*    </button>*/}
        {/*  </div>*/}
        {/*</div>*/}

        {/* ── Patient selector bar ── */}
        <div className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex shrink-0 items-center gap-2">
            <div className="bg-brand-100 dark:bg-brand-900/30 flex h-8 w-8 items-center justify-center rounded-lg">
              <svg
                className="text-brand-600 dark:text-brand-400 h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
            </div>
            <span className="text-sm font-semibold text-gray-600 dark:text-gray-300">
              {t('therapeuticPlanPage.patient')}
            </span>
          </div>
          <div className="flex-1">
            <PatientSelector
              value={patientId}
              initialName={patientId && patientName ? `${patientName} ${patientSurname}` : null}
              onChange={(id, name, surname, fiscalCode) => {
                setPatientId(id);
                setPatientName(name);
                setPatientSurname(surname);
                setPatientFiscalCode(fiscalCode);
                setPlannedAppointments([]);
              }}
            />
          </div>
          {patientId && patientName && (
            <div className="hidden shrink-0 items-center gap-2 sm:flex">
              <div className="bg-brand-500 flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold text-white shadow-sm">
                {patientSurname[0]}
                {patientName[0]}
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900 dark:text-white">
                  {patientSurname} {patientName}
                </p>
                {patientFiscalCode && <p className="font-mono text-xs text-gray-400">{patientFiscalCode}</p>}
              </div>
            </div>
          )}
        </div>

        {/* ── Legend ── */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-gray-300 dark:bg-gray-600" />
            {t('therapeuticPlanPage.legend.grayBadge')}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-blue-500" />
            {t('therapeuticPlanPage.legend.blueDots')}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {t('therapeuticPlanPage.legend.greenDots')}
          </div>
        </div>

        {/* ── Dual Calendar ── */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <EyeCalendar
            eye={EyeSide.RIGHT}
            currentMonth={odMonth}
            onMonthChange={setOdMonth}
            plannedAppointments={plannedAppointments}
            existingAppointments={existingAppointments}
            patientId={patientId}
            externalActiveDay={odExternalDay}
            onExternalDayHandled={() => setOdExternalDay(null)}
            onAddAppointment={handleAddAppointment}
            onEditAppointment={handleEditAppointment}
            onRemoveAppointment={handleRemoveAppointment}
          />
          <EyeCalendar
            eye={EyeSide.LEFT}
            currentMonth={osMonth}
            onMonthChange={setOsMonth}
            plannedAppointments={plannedAppointments}
            existingAppointments={existingAppointments}
            patientId={patientId}
            externalActiveDay={osExternalDay}
            onExternalDayHandled={() => setOsExternalDay(null)}
            onAddAppointment={handleAddAppointment}
            onEditAppointment={handleEditAppointment}
            onRemoveAppointment={handleRemoveAppointment}
          />
        </div>

        {/* ── Therapeutic Plan List ── */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-4 flex items-center gap-2">
            <div className="bg-brand-100 dark:bg-brand-900/30 flex h-7 w-7 items-center justify-center rounded-lg">
              <svg
                className="text-brand-600 dark:text-brand-400 h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
            </div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              {t('therapeuticPlanPage.headerTitle')}
            </h2>
          </div>
          <TherapeuticPlanList
            appointments={plannedAppointments}
            onEdit={(appt) => {
              // Navigate the correct calendar to the month of the appointment and open the form
              if (appt.eye === EyeSide.RIGHT) {
                setOdMonth(new Date(appt.date + 'T12:00:00'));
                setOdExternalDay(appt.date);
              } else {
                setOsMonth(new Date(appt.date + 'T12:00:00'));
                setOsExternalDay(appt.date);
              }
              // Scroll to top so user sees the calendar open
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onRemove={handleRemoveAppointment}
          />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 justify-end">
          <button
            onClick={() => navigate(ROUTES.CALENDAR)}
            className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            {t('common:cancel')}
          </button>
          <button
            disabled={!canSave}
            onClick={() => handleSave(false)}
            className="bg-brand-500 shadow-brand-500/20 hover:bg-brand-600 flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-lg transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          >
            {isSaving ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            )}
            {t('therapeuticPlanPage.savePlan')}
            {plannedAppointments.length > 0 && (
              <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-xs">
                {plannedAppointments.length}
              </span>
            )}
          </button>
          <button
            disabled={!canSave}
            onClick={() => handleSave(true)}
            className="flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-600 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
              />
            </svg>
            {t('therapeuticPlanPage.saveAndPrint')}
          </button>
        </div>
      </div>
    </>
  );
};
