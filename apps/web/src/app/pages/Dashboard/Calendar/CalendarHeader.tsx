import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, CalenderIcon, ListIcon, GridIcon } from '../../../icons';
import LiveSearchSelect from '@fe/app/components/form/LiveSearchSelect';

interface CalendarHeaderProps {
  currentDate: Date;
  viewType: 'month' | 'week' | 'year';
  onViewChange: (view: 'month' | 'week' | 'year') => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onNewAppointment: () => void;
  treatmentTypes: { id: number; name: string }[];
  selectedTreatmentTypeId: number | 'all';
  onTreatmentTypeChange: (id: number | 'all') => void;
}

export const CalendarHeader: React.FC<CalendarHeaderProps> = ({
  currentDate,
  viewType,
  onViewChange,
  onPrev,
  onNext,
  onToday,
  onNewAppointment,
  treatmentTypes,
  selectedTreatmentTypeId,
  onTreatmentTypeChange,
}) => {
  const { t } = useTranslation('common');

  // Format month/year
  const title = viewType === 'year'
    ? currentDate.getFullYear().toString()
    : currentDate.toLocaleDateString('it-IT', {
        month: 'long',
        year: 'numeric',
      });

  const options = [
    { value: '', label: t('calendar.filter.all', 'Tutti i trattamenti') },
    ...treatmentTypes.map((tt) => ({ value: String(tt.id), label: tt.name })),
  ];

  return (
    <div className="mb-6 flex flex-col justify-between space-y-4 lg:flex-row lg:items-center lg:space-y-0">
      <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:space-x-4 sm:space-y-0">
        <h2 className="text-xl font-bold capitalize text-gray-800 dark:text-white/90 sm:text-2xl min-w-[177px]">
          {title}
        </h2>
        <div className="flex items-center rounded-lg bg-gray-100 p-1 dark:bg-gray-800">
          <button
            onClick={onPrev}
            className="rounded p-1 text-gray-600 hover:bg-white hover:shadow-sm dark:text-gray-400 dark:hover:bg-gray-700"
          >
            <ChevronLeftIcon className="h-5 w-5" />
          </button>
          <button
            onClick={onToday}
            className="px-3 py-1 text-sm font-medium text-gray-700 hover:text-brand-500 dark:text-gray-300 dark:hover:text-brand-400"
          >
            {t('calendar.today', 'Oggi')}
          </button>
          <button
            onClick={onNext}
            className="rounded p-1 text-gray-600 hover:bg-white hover:shadow-sm dark:text-gray-400 dark:hover:bg-gray-700"
          >
            <ChevronRightIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Filtro Trattamento con LiveSearchSelect */}
        <div className="flex items-center space-x-2 w-64 sm:w-72">
          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest dark:text-gray-500 whitespace-nowrap">
            {t('calendar.filter.treatmentType', 'Trattamento')}:
          </label>
          <div className="w-full">
            <LiveSearchSelect
              options={options}
              onChange={(val) => onTreatmentTypeChange(val === '' ? 'all' : Number(val))}
              defaultValue={selectedTreatmentTypeId === 'all' ? '' : String(selectedTreatmentTypeId)}
              placeholder={t('calendar.filter.all', 'Tutti i trattamenti')}
              className="h-9! py-1.5! text-xs! bg-white! dark:bg-gray-900! border-gray-200 dark:border-gray-800"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-lg bg-gray-100 p-1 dark:bg-gray-800">
          <button
            onClick={() => onViewChange('week')}
            className={`flex items-center space-x-1 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
              viewType === 'week'
                ? 'bg-white text-brand-500 shadow-sm dark:bg-gray-700 dark:text-brand-400'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            <ListIcon className="h-4 w-4" />
            <span>{t('calendar.view.week', 'Settimana')}</span>
          </button>
          <button
            onClick={() => onViewChange('month')}
            className={`flex items-center space-x-1 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
              viewType === 'month'
                ? 'bg-white text-brand-500 shadow-sm dark:bg-gray-700 dark:text-brand-400'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            <CalenderIcon className="h-4 w-4" />
            <span>{t('calendar.view.month', 'Mese')}</span>
          </button>
          <button
            onClick={() => onViewChange('year')}
            className={`flex items-center space-x-1 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
              viewType === 'year'
                ? 'bg-white text-brand-500 shadow-sm dark:bg-gray-700 dark:text-brand-400'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            <GridIcon className="h-4 w-4" />
            <span>{t('calendar.view.year', 'Anno')}</span>
          </button>
        </div>

        <button
          onClick={onNewAppointment}
          className="flex items-center space-x-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-600"
        >
          <PlusIcon className="h-5 w-5" />
          <span className="hidden sm:inline">{t('calendar.newTherapeuticPlan', 'Nuovo Piano Terapeutico')}</span>
        </button>
      </div>
    </div>
  );
};
