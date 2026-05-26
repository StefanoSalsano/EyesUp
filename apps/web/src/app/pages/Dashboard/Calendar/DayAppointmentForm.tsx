import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { TimeSlot, EyeSide } from '@eyesup/contracts';
import { useTreatmentTypes } from '@fe/app/hooks/useTreatmentTypes';
import { useDrugs } from '@fe/app/hooks/useDrugs';
import type { PlannedAppointment } from './therapeuticPlanPdf';
import { Modal } from '@fe/app/components/ui/modal';
import { generateId } from '@fe/app/helpers/uuid';

interface DayAppointmentFormProps {
  isOpen: boolean;
  date: string;
  eye: EyeSide;
  patientId: number;
  existingForDay: PlannedAppointment[];
  editingAppt: PlannedAppointment | null;
  onAdd: (appt: PlannedAppointment) => void;
  onRemove: (localId: string) => void;
  onClose: () => void;
}

export const DayAppointmentForm: React.FC<DayAppointmentFormProps> = ({
  isOpen,
  date,
  eye,
  patientId,
  existingForDay,
  editingAppt,
  onAdd,
  onRemove,
  onClose,
}) => {
  const { t, i18n } = useTranslation(['therapeuticPlan', 'common']);
  const [timeSlot, setTimeSlot] = useState<TimeSlot>(editingAppt?.timeSlot ?? TimeSlot.MORNING);
  const [treatmentTypeId, setTreatmentTypeId] = useState<number | null>(editingAppt?.typeId ?? null);
  const [drugId, setDrugId] = useState<number | null>(editingAppt?.drugId ?? null);
  const [notes, setNotes] = useState<string>(editingAppt?.notes ?? '');

  useEffect(() => {
    if (isOpen) {
      setTimeSlot(editingAppt?.timeSlot ?? TimeSlot.MORNING);
      setTreatmentTypeId(editingAppt?.typeId ?? null);
      setDrugId(editingAppt?.drugId ?? null);
      setNotes(editingAppt?.notes ?? '');
    }
  }, [isOpen, editingAppt]);

  const { data: treatmentTypesData } = useTreatmentTypes();
  const treatmentTypes = treatmentTypesData?.pages.flatMap((p) => p.data) || [];
  const { data: drugsData } = useDrugs();
  const drugs = drugsData?.pages.flatMap((p) => p.data) || [];

  const selectedTreatmentType = treatmentTypes.find((tt) => tt.id === treatmentTypeId);

  const handleSubmit = () => {
    const appt: PlannedAppointment = {
      localId: editingAppt?.localId ?? generateId(),
      patientId,
      eye,
      date,
      timeSlot,
      typeId: treatmentTypeId ?? undefined,
      typeLabel: selectedTreatmentType?.name,
      drugId: drugId ?? undefined,
      drugLabel: drugs.find((d) => d.id === drugId)?.name,
      notes: notes.trim() || undefined,
    };
    onAdd(appt);
    onClose();
  };

  const formattedDate = new Date(date + 'T12:00:00').toLocaleDateString(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const isOD = eye === EyeSide.RIGHT;
  const eyeLabel = isOD ? t('common:calendar.wizard.rightEyeOD') : t('common:calendar.wizard.leftEyeOS');
  const accentBg = isOD ? 'bg-blue-500' : 'bg-emerald-500';
  const accentBgLight = isOD ? 'bg-blue-50 dark:bg-blue-900/20' : 'bg-emerald-50 dark:bg-emerald-900/20';
  const accentColor = isOD ? 'text-blue-700 dark:text-blue-300' : 'text-emerald-700 dark:text-emerald-300';
  const accentBorder = isOD ? 'border-blue-200 dark:border-blue-800' : 'border-emerald-200 dark:border-emerald-800';
  const accentFocus = isOD
    ? 'focus:border-blue-400 focus:ring-blue-400/20'
    : 'focus:border-emerald-400 focus:ring-emerald-400/20';

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="w-full max-w-md overflow-hidden p-0">
      {/* Modal Header */}
      <div className={`border-b px-6 py-5 ${accentBgLight} ${accentBorder}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${accentBg} text-sm font-bold text-white shadow-sm`}>
              {isOD ? 'OD' : 'OS'}
            </div>
            <div>
              <p className={`text-[11px] font-bold uppercase tracking-wider ${accentColor}`}>
                {eyeLabel}
              </p>
              <p className="mt-0.5 text-base font-bold capitalize text-gray-900 dark:text-white">
                {formattedDate}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-5 p-6">
        {/* Already planned on this day */}
        {existingForDay.length > 0 && !editingAppt && (
          <div className={`rounded-xl border p-3 ${accentBgLight} ${accentBorder}`}>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              {t('dayAppointmentForm.alreadyPlanned')}
            </p>
            <div className="flex flex-col gap-1.5">
              {existingForDay.map((a) => (
                <div
                  key={a.localId}
                  className="flex items-center justify-between rounded-lg bg-white/80 px-3 py-2 shadow-sm dark:bg-gray-800/80"
                >
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {a.timeSlot === TimeSlot.MORNING ? `☀ ${t('common:calendar.wizard.morning')}` : `🌙 ${t('common:calendar.wizard.afternoon')}`}
                    {a.typeLabel ? ` · ${a.typeLabel}` : ''}
                  </span>
                  <button
                    onClick={() => onRemove(a.localId)}
                    className="ml-3 rounded-lg p-1 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20"
                  >
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] font-semibold text-gray-500">
              {t('dayAppointmentForm.addAnother')}
            </p>
          </div>
        )}

        {/* Time slot */}
        <div>
          <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
            {t('dayAppointmentForm.timeSlot')} <span className="text-red-400">*</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTimeSlot(TimeSlot.MORNING)}
              className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition-all ${
                timeSlot === TimeSlot.MORNING
                  ? `${accentBg} border-transparent text-white shadow-md`
                  : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:border-gray-600'
              }`}
            >
              <span className="text-base">☀</span>
              {t('common:calendar.wizard.morning')}
            </button>
            <button
              type="button"
              onClick={() => setTimeSlot(TimeSlot.AFTERNOON)}
              className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition-all ${
                timeSlot === TimeSlot.AFTERNOON
                  ? `${accentBg} border-transparent text-white shadow-md`
                  : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:border-gray-600'
              }`}
            >
              <span className="text-base">🌙</span>
              {t('common:calendar.wizard.afternoon')}
            </button>
          </div>
        </div>

        {/* Treatment type */}
        <div>
          <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
            {t('dayAppointmentForm.plannedTreatment')}{' '}
            <span className="ml-1 text-xs font-normal text-gray-400">({t('common:optional')})</span>
          </label>
          <select
            className={`w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition-all focus:ring-2 dark:border-gray-700 dark:bg-gray-800 dark:text-white ${accentFocus}`}
            value={treatmentTypeId ?? ''}
            onChange={(e) => {
              setTreatmentTypeId(Number(e.target.value) || null);
              setDrugId(null);
            }}
          >
            <option value="">{t('dayAppointmentForm.noTreatment')}</option>
            {treatmentTypes.map((tt) => (
              <option key={tt.id} value={tt.id}>
                {tt.name}
              </option>
            ))}
          </select>
        </div>

        {/* Drug */}
        <div className={`transition-all duration-200 ${!selectedTreatmentType?.hasDrug ? 'pointer-events-none opacity-40' : ''}`}>
          <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
            {t('dayAppointmentForm.drug')}{' '}
            <span className="ml-1 text-xs font-normal text-gray-400">({t('common:optional')})</span>
          </label>
          <select
            className={`w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition-all focus:ring-2 dark:border-gray-700 dark:bg-gray-800 dark:text-white ${accentFocus}`}
            value={drugId ?? ''}
            onChange={(e) => setDrugId(Number(e.target.value) || null)}
            disabled={!selectedTreatmentType?.hasDrug}
          >
            <option value="">{t('dayAppointmentForm.noDrug')}</option>
            {drugs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Notes */}
        <div>
          <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
            {t('dayAppointmentForm.notes')}{' '}
            <span className="ml-1 text-xs font-normal text-gray-400">({t('common:optional')})</span>
          </label>
          <textarea
            className={`w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition-all focus:ring-2 dark:border-gray-700 dark:bg-gray-800 dark:text-white ${accentFocus}`}
            rows={3}
            placeholder={t('dayAppointmentForm.notesPlaceholder')}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </div>

      {/* Footer actions */}
      <div className="flex items-center gap-3 border-t border-gray-100 bg-gray-50/50 px-6 py-4 dark:border-gray-800 dark:bg-gray-800/20">
        {editingAppt && (
          <button
            onClick={() => {
              onRemove(editingAppt.localId);
              onClose();
            }}
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition-all hover:bg-red-50 active:scale-95 dark:border-red-800 dark:bg-transparent dark:hover:bg-red-900/20"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            {t('dayAppointmentForm.remove')}
          </button>
        )}
        <button
          onClick={onClose}
          className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition-all hover:bg-gray-50 active:scale-95 dark:border-gray-700 dark:bg-transparent dark:text-gray-300 dark:hover:bg-gray-800"
        >
          {t('dayAppointmentForm.cancel')}
        </button>
        <button
          onClick={handleSubmit}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-lg transition-all active:scale-95 ${accentBg} hover:opacity-90`}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
          {editingAppt ? t('dayAppointmentForm.updateAppointment') : t('dayAppointmentForm.addToPlan')}
        </button>
      </div>
    </Modal>
  );
};
