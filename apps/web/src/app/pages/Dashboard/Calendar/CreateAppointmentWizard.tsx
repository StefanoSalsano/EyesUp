import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { EyeSide, TimeSlot } from '@eyesup/contracts';
import type { AppointmentResponseDto, CreateAppointmentDto } from '@eyesup/contracts';
import { Modal } from '@fe/app/components/ui/modal';
import {
  EyeIcon,
  CheckCircleIcon,
  ArrowRightIcon,
  ChevronLeftIcon,
  UserIcon,
  CalenderIcon,
  PillIcon,
  ItemsIcon
} from '../../../icons';
import { addDays, addWeeks } from './calendar.utils';
import { usePatients } from '@fe/app/hooks/usePatients';
import { useTreatmentTypes } from '@fe/app/hooks/useTreatmentTypes';
import { useDrugs } from '@fe/app/hooks/useDrugs';

const PatientSelector = ({ value, initialName, onChange, disabled, t }: { value: number | null, initialName?: string | null, onChange: (id: number, name?: string, surname?: string) => void, disabled?: boolean, t: TFunction }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const { data, isLoading } = usePatients({ search: debouncedSearch });
  const patients = data?.pages.flatMap(p => p.data) || [];

  const selectedPatient = patients.find(p => p.id === value);
  // Se c'è un valore selezionato e non stiamo cercando attivamente, mostriamo il nome
  const displayValue = (!isOpen && (selectedPatient ? `${selectedPatient.name} ${selectedPatient.surname}` : initialName)) || searchTerm;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [wrapperRef]);

  // Se value esiste ma il paziente non è nei risultati (ad esempio search cambiato o prima pagina caricata che non lo contiene)
  // Potremmo gestire fetch del paziente singolo, ma per la selezione va bene

  return (
    <div className="relative" ref={wrapperRef}>
      <input
        type="text"
        disabled={disabled}
        className={`w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        placeholder={t('calendar.wizard.searchPatient', 'Cerca paziente (nome, cognome, CF)...')}
        value={displayValue}
        onFocus={() => { if (!disabled) setIsOpen(true); }}
        onChange={(e) => {
          if (disabled) return;
          setSearchTerm(e.target.value);
          setIsOpen(true);
        }}
      />
      {isOpen && (
        <div className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
          {isLoading && <div className="p-3 text-sm text-gray-500">{t('common:loading', 'Caricamento...')}</div>}
          {!isLoading && patients.length === 0 && (
            <div className="p-3 text-sm text-gray-500">{t('calendar.wizard.noPatientFound', 'Nessun paziente trovato.')}</div>
          )}
          {!isLoading && patients.map(p => (
            <div
              key={p.id}
              className="cursor-pointer p-3 text-sm hover:bg-brand-50 dark:hover:bg-brand-900/20 dark:text-white"
              onClick={() => {
                onChange(p.id, p.name, p.surname);
                setSearchTerm('');
                setIsOpen(false);
              }}
            >
              <div className="font-medium">{p.name} {p.surname}</div>
              <div className="text-xs text-gray-500">{p.fiscalCode || 'N/D'}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface CreateAppointmentWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: CreateAppointmentDto) => void;
  initialData?: Partial<AppointmentResponseDto> | null;
}

export const CreateAppointmentWizard: React.FC<CreateAppointmentWizardProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
}) => {
  const { t } = useTranslation('common');
  const [step, setStep] = useState(1);

  // Form State
  const [patientId, setPatientId] = useState<number | null>(null);
  const [patientName, setPatientName] = useState<string | null>(null);
  const [patientSurname, setPatientSurname] = useState<string | null>(null);
  const [eye, setEye] = useState<EyeSide | null>(null);

  const [baseDate, setBaseDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [skipAmount, setSkipAmount] = useState<number>(0);
  const [skipType, setSkipType] = useState<'weeks' | 'days'>('weeks');
  const [calculatedDate, setCalculatedDate] = useState<Date>(new Date());

  const [timeSlot, setTimeSlot] = useState<TimeSlot>(TimeSlot.MORNING);
  const [notes, setNotes] = useState<string>('');

  const [treatmentTypeId, setTreatmentTypeId] = useState<number | null>(null);
  const [treatmentTypeName, setTreatmentTypeName] = useState<string | null>(null);
  const [drugId, setDrugId] = useState<number | null>(null);
  const [drugName, setDrugName] = useState<string | null>(null);

  const { data: treatmentTypesData } = useTreatmentTypes();
  const treatmentTypes = treatmentTypesData?.pages.flatMap(p => p.data) || [];

  const { data: drugsData } = useDrugs();
  const drugs = drugsData?.pages.flatMap(p => p.data) || [];

  const selectedTreatmentType = treatmentTypes.find((tt) => tt.id === treatmentTypeId);

  useEffect(() => {
    if (treatmentTypeId && selectedTreatmentType && !selectedTreatmentType.hasDrug) {
      setDrugId(null);
      setDrugName(null);
    }
  }, [treatmentTypeId, selectedTreatmentType]);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        if (initialData.patientId != null) setPatientId(initialData.patientId);
        if (initialData.patientName != null) setPatientName(initialData.patientName);
        if (initialData.patientSurname != null) setPatientSurname(initialData.patientSurname);
        if (initialData.eye != null) setEye(initialData.eye as EyeSide);
        if (initialData.date != null) {
          const d = new Date(initialData.date);
          setBaseDate(d.toISOString().split('T')[0]);
          setCalculatedDate(d);
        }
        if (initialData.timeSlot != null) setTimeSlot(initialData.timeSlot as TimeSlot);
        if (initialData.notes) setNotes(initialData.notes);
        if (initialData.typeId !== undefined) setTreatmentTypeId(initialData.typeId);
        if (initialData.treatmentTypeName !== undefined) setTreatmentTypeName(initialData.treatmentTypeName);
        if (initialData.drugId !== undefined) setDrugId(initialData.drugId);
        if (initialData.drugName !== undefined) setDrugName(initialData.drugName);

        // Se abbiamo l'ID vuol dire che è un vero appuntamento in modifica, altrimenti stiamo solo precompilando
        if (initialData.id) {
          setStep(2);
        } else if (initialData.patientId != null && initialData.eye != null && initialData.date != null) {
          // Se abbiamo tutti i dati per un appuntamento pianificato (da un trattamento), vai diretto al riepilogo
          setStep(3);
        } else {
          setStep(1);
        }
      } else {
        resetForm();
      }
    }
  }, [isOpen, initialData]);

  const resetForm = () => {
    setStep(1);
    setPatientId(null);
    setPatientName(null);
    setPatientSurname(null);
    setEye(null);
    setBaseDate(new Date().toISOString().split('T')[0]);
    setSkipAmount(0);
    setSkipType('weeks');
    setCalculatedDate(new Date());
    setTimeSlot(TimeSlot.MORNING);
    setNotes('');
    setTreatmentTypeId(null);
    setTreatmentTypeName(null);
    setDrugId(null);
    setDrugName(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleCalculateDate = () => {
    let d = new Date(baseDate);
    if (skipAmount > 0) {
      if (skipType === 'weeks') {
        d = addWeeks(d, skipAmount);
      } else {
        d = addDays(d, skipAmount);
      }
    }
    setCalculatedDate(d);
  };

  const adjustDate = (days: number) => {
    setCalculatedDate(prev => addDays(prev, days));
  };

  const handleNext = () => {
    if (step === 1 && patientId && eye) {
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    }
  };

  const handleSave = () => {
    if (patientId && eye) {
      onSave({
        patientId,
        eye,
        date: calculatedDate.toISOString().split('T')[0],
        timeSlot,
        typeId: treatmentTypeId || undefined,
        drugId: drugId || undefined,
        notes: notes || undefined,
      });
      handleClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} className="w-full max-w-2xl overflow-hidden p-0">
      <div className="relative border-b border-gray-100 p-6 sm:p-8 dark:border-gray-800">
        <div className="flex flex-col space-y-2 pr-12">
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
            {initialData?.id
              ? t('calendar.editAppointment', 'Modifica Appuntamento')
              : t('calendar.newAppointment', 'Nuovo Appuntamento')}
          </h3>
          <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
            <span className={step === 1 ? 'text-brand-500' : ''}>
              {t('calendar.wizard.step1', '1. Paziente')}
            </span>
            <span className="text-gray-300 dark:text-gray-700">/</span>
            <span className={step === 2 ? 'text-brand-500' : ''}>{t('calendar.wizard.step2', '2. Data')}</span>
            <span className="text-gray-300 dark:text-gray-700">/</span>
            <span className={step === 3 ? 'text-brand-500' : ''}>
              {t('calendar.wizard.step3', '3. Conferma')}
            </span>
          </div>
        </div>
      </div>

      <div className="p-6 sm:p-8">
        <div className="min-h-[400px] transition-all duration-300 ease-in-out">
        {/* STEP 1: Paziente e Occhio */}
        {step === 1 && (
          <div className="animate-in fade-in slide-in-from-right-4 space-y-6 duration-300">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                {t('calendar.patient', 'Paziente')} <span className="text-red-500">*</span>
              </label>
              <PatientSelector
                value={patientId}
                initialName={patientName && patientSurname ? `${patientName} ${patientSurname}` : null}
                onChange={(id, name, surname) => {
                  setPatientId(id);
                  if (name) setPatientName(name);
                  if (surname) setPatientSurname(surname);
                }}
                disabled={!!initialData?.id}
                t={t}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                {t('calendar.wizard.eyeToTreat', 'Occhio da trattare')}{' '}
                <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  disabled={!!initialData?.id}
                  onClick={() => setEye(EyeSide.RIGHT)}
                  className={`flex flex-col items-center justify-center rounded-xl border p-4 transition-all ${
                    eye === EyeSide.RIGHT
                      ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/20 dark:text-brand-300'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400'
                  } ${initialData?.id ? 'cursor-not-allowed opacity-50' : ''}`}
                >
                  <EyeIcon className="mb-2 h-8 w-8" />
                  <span className="font-semibold">
                    {t('calendar.wizard.rightEyeOD', 'Occhio Destro (OD)')}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={!!initialData?.id}
                  onClick={() => setEye(EyeSide.LEFT)}
                  className={`flex flex-col items-center justify-center rounded-xl border p-4 transition-all ${
                    eye === EyeSide.LEFT
                      ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/20 dark:text-brand-300'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400'
                  } ${initialData?.id ? 'cursor-not-allowed opacity-50' : ''}`}
                >
                  <EyeIcon className="mb-2 h-8 w-8" />
                  <span className="font-semibold">
                    {t('calendar.wizard.leftEyeOS', 'Occhio Sinistro (OS)')}
                  </span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 border-t border-gray-100 pt-6 sm:grid-cols-2 dark:border-gray-800">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {t('calendar.wizard.plannedTreatment', 'Trattamento Pianificato (Opzionale)')}
                </label>
                <select
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-lg border border-gray-300 p-3 outline-none focus:ring-1 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  value={treatmentTypeId || ''}
                  onChange={(e) => setTreatmentTypeId(Number(e.target.value) || null)}
                >
                  <option value="">
                    {t('calendar.wizard.noTreatmentPlanned', '-- Nessun Trattamento --')}
                  </option>
                  {treatmentTypes.map((tt) => (
                    <option key={tt.id} value={tt.id}>
                      {tt.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className={`transition-all duration-300 ${!selectedTreatmentType?.hasDrug ? 'opacity-50' : ''}`}>
                <label className={`mb-2 block text-sm font-medium transition-colors ${!selectedTreatmentType?.hasDrug ? 'text-gray-400' : 'text-gray-700 dark:text-gray-300'}`}>
                  {t('calendar.wizard.drug', 'Farmaco (Opzionale)')}
                </label>
                <select
                  className={`focus:border-brand-500 focus:ring-brand-500 w-full rounded-lg border p-3 outline-none focus:ring-1 transition-all duration-200 ${
                    !selectedTreatmentType?.hasDrug
                      ? 'cursor-not-allowed border-gray-200 bg-gray-50/50 text-gray-400 dark:border-gray-800 dark:bg-gray-900/40'
                      : 'border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white'
                  }`}
                  value={drugId || ''}
                  onChange={(e) => setDrugId(Number(e.target.value) || null)}
                  disabled={!selectedTreatmentType?.hasDrug}
                >
                  <option value="">{t('calendar.wizard.noDrugSelected', '-- Nessun Farmaco --')}</option>
                  {drugs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Calcolo Data */}
        {step === 2 && (
          <div className="animate-in fade-in slide-in-from-right-4 space-y-6 duration-300">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {t('calendar.wizard.startDate', 'Data di Partenza')}
                </label>
                <input
                  type="date"
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-lg border border-gray-300 p-3 outline-none focus:ring-1 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  value={baseDate}
                  onChange={(e) => setBaseDate(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {t('calendar.wizard.advancement', 'Avanzamento')}
                </label>
                <div className="flex space-x-2">
                  <input
                    type="number"
                    min="0"
                    className="focus:border-brand-500 focus:ring-brand-500 w-24 rounded-lg border border-gray-300 p-3 outline-none focus:ring-1 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    value={skipAmount}
                    onChange={(e) => setSkipAmount(Number(e.target.value))}
                  />
                  <select
                    className="focus:border-brand-500 focus:ring-brand-500 flex-1 rounded-lg border border-gray-300 p-3 outline-none focus:ring-1 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    value={skipType}
                    onChange={(e) => setSkipType(e.target.value as 'weeks' | 'days')}
                  >
                    <option value="weeks">{t('calendar.wizard.weeks', 'Settimane')}</option>
                    <option value="days">{t('calendar.wizard.days', 'Giorni')}</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleCalculateDate}
                className="rounded-lg bg-gray-100 px-6 py-2 font-medium text-gray-700 transition-colors hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
              >
                {t('calendar.wizard.calculateDate', 'Calcola Data')}
              </button>
            </div>

            <div className="border-brand-200 bg-brand-50 dark:border-brand-800 dark:bg-brand-900/10 rounded-xl border p-6 text-center">
              <p className="text-brand-600 dark:text-brand-400 text-sm font-medium">
                {t('calendar.wizard.proposedDate', 'Data Proposta')}
              </p>
              <p className="my-2 text-3xl font-bold text-gray-900 capitalize dark:text-white">
                {calculatedDate.toLocaleDateString('it-IT', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>

              <div className="mt-4 flex justify-center space-x-2">
                <button
                  onClick={() => adjustDate(-2)}
                  className="rounded bg-white px-3 py-1 text-sm font-medium text-gray-600 shadow-sm hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  -2 gg
                </button>
                <button
                  onClick={() => adjustDate(-1)}
                  className="rounded bg-white px-3 py-1 text-sm font-medium text-gray-600 shadow-sm hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  -1 g
                </button>
                <button
                  onClick={() => adjustDate(1)}
                  className="rounded bg-white px-3 py-1 text-sm font-medium text-gray-600 shadow-sm hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  +1 g
                </button>
                <button
                  onClick={() => adjustDate(2)}
                  className="rounded bg-white px-3 py-1 text-sm font-medium text-gray-600 shadow-sm hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  +2 gg
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Conferma e Slot */}
        {step === 3 && (
          <div className="animate-in fade-in slide-in-from-right-4 space-y-6 duration-300">
            <div className="rounded-2xl border border-gray-100 bg-gray-50/50 p-6 dark:border-gray-800 dark:bg-gray-800/30">
              <h4 className="mb-4 flex items-center space-x-2 text-sm font-bold tracking-wider text-gray-400 uppercase dark:text-gray-500">
                <CheckCircleIcon className="h-4 w-4" />
                <span>{t('calendar.wizard.summary', 'Riepilogo')}</span>
              </h4>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex items-start space-x-3 rounded-xl bg-white p-3 shadow-sm dark:bg-gray-800">
                  <div className="rounded-lg bg-blue-50 p-2 text-blue-500 dark:bg-blue-900/20">
                    <CalenderIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="block text-xs font-medium text-gray-400">
                      {t('calendar.wizard.scheduledDate', 'Data Schedulata')}
                    </span>
                    <span className="font-bold text-gray-900 capitalize dark:text-white">
                      {calculatedDate.toLocaleDateString('it-IT', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                <div className="flex items-start space-x-3 rounded-xl bg-white p-3 shadow-sm dark:bg-gray-800">
                  <div className="rounded-lg bg-purple-50 p-2 text-purple-500 dark:bg-purple-900/20">
                    <UserIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="block text-xs font-medium text-gray-400">{t('calendar.patient', 'Paziente')}</span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {patientName} {patientSurname}
                    </span>
                  </div>
                </div>

                <div className="flex items-start space-x-3 rounded-xl bg-white p-3 shadow-sm dark:bg-gray-800">
                  <div className="rounded-lg bg-orange-50 p-2 text-orange-500 dark:bg-orange-900/20">
                    <EyeIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="block text-xs font-medium text-gray-400">{t('calendar.eye', 'Occhio')}</span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {eye === EyeSide.RIGHT
                        ? t('calendar.wizard.rightEyeODShort', 'Destro (OD)')
                        : t('calendar.wizard.leftEyeOSShort', 'Sinistro (OS)')}
                    </span>
                  </div>
                </div>

                {(treatmentTypeId || drugId) && (
                  <div className="flex items-start space-x-3 rounded-xl bg-white p-3 shadow-sm dark:bg-gray-800">
                    <div className="rounded-lg bg-green-50 p-2 text-green-500 dark:bg-green-900/20">
                      <ItemsIcon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="block text-xs font-medium text-gray-400">
                        {t('calendar.wizard.treatment', 'Trattamento')}
                      </span>
                      <span className="block truncate font-bold text-gray-900 dark:text-white">
                        {treatmentTypes.find((tt) => tt.id === treatmentTypeId)?.name || treatmentTypeName || '-'}
                      </span>
                      {drugId && (
                        <span className="mt-1 flex items-center space-x-1 text-xs text-gray-500">
                          <PillIcon className="h-3 w-3" />
                          <span className="truncate">{drugs.find((d) => d.id === drugId)?.name || drugName}</span>
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                {t('calendar.wizard.timeSlot', 'Fascia Oraria')} <span className="text-red-500">*</span>
              </label>
              <div className="flex space-x-4">
                <button
                  type="button"
                  onClick={() => setTimeSlot(TimeSlot.MORNING)}
                  className={`flex-1 rounded-lg border py-3 font-medium transition-colors ${
                    timeSlot === TimeSlot.MORNING
                      ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/20 dark:text-brand-300'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400'
                  }`}
                >
                  <span role="img" aria-label="morning">
                    ☀
                  </span>{' '}
                  {t('calendar.wizard.morning', 'Mattina')}
                </button>
                <button
                  type="button"
                  onClick={() => setTimeSlot(TimeSlot.AFTERNOON)}
                  className={`flex-1 rounded-lg border py-3 font-medium transition-colors ${
                    timeSlot === TimeSlot.AFTERNOON
                      ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/20 dark:text-brand-300'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400'
                  }`}
                >
                  <span role="img" aria-label="afternoon">
                    🌙
                  </span>{' '}
                  {t('calendar.wizard.afternoon', 'Pomeriggio')}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                {t('calendar.wizard.notesOptional', 'Note (opzionale)')}
              </label>
              <textarea
                className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-lg border border-gray-300 p-3 outline-none focus:ring-1 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                rows={3}
                placeholder={t(
                  'calendar.wizard.addNoteForAppointment',
                  'Aggiungi una nota per questo appuntamento...',
                )}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              ></textarea>
            </div>
          </div>
        )}
      </div>

      </div>

      <div className="flex justify-between border-t border-gray-100 bg-gray-50/30 p-6 sm:px-8 dark:border-gray-800 dark:bg-gray-800/10">
        {step > 1 ? (
          <button
            onClick={() => setStep(step - 1)}
            className="flex items-center space-x-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-600 transition-all hover:bg-gray-100 active:scale-95 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            <ChevronLeftIcon className="h-5 w-5" />
            <span>{t('calendar.wizard.back', 'Indietro')}</span>
          </button>
        ) : (
          <div></div> // Spacer
        )}

        {step < 3 ? (
          <button
            onClick={handleNext}
            disabled={step === 1 && (!patientId || !eye)}
            className="group bg-brand-500 hover:bg-brand-600 flex items-center space-x-2 rounded-xl px-8 py-2.5 text-sm font-bold text-white shadow-lg shadow-brand-500/20 transition-all active:scale-95 disabled:opacity-50 disabled:shadow-none"
          >
            <span>{t('calendar.wizard.next', 'Avanti')}</span>
            <ArrowRightIcon className="h-5 w-5 transition-transform group-hover:translate-x-1" />
          </button>
        ) : (
          <button
            onClick={handleSave}
            className="group flex items-center space-x-2 rounded-xl bg-green-500 px-8 py-2.5 text-sm font-bold text-white shadow-lg shadow-green-500/20 transition-all active:scale-95 hover:bg-green-600"
          >
            <CheckCircleIcon className="h-5 w-5" />
            <span>
              {initialData?.id ? t('common.save', 'Salva') : t('common.confirmAndSave', 'Conferma e Salva')}
            </span>
          </button>
        )}
      </div>
    </Modal>
  );
};
