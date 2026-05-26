import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarHeader } from './CalendarHeader';
import { CalendarMonthView } from './CalendarMonthView';
import { CalendarWeekView } from './CalendarWeekView';
import { CalendarYearView } from './CalendarYearView';
import { AppointmentDetailModal } from './AppointmentDetailModal';
import { TreatmentDetailModal } from './TreatmentDetailModal';
import { CreateAppointmentWizard } from './CreateAppointmentWizard';
import { TreatmentEditor, TreatmentEditorProps } from '../Patients/TreatmentEditor';
import { useCalendarQuery } from '@fe/app/hooks/useCalendar';
import { useTreatmentTypes } from '@fe/app/hooks/useTreatmentTypes';
import { appointmentsApi } from '@fe/app/api/appointments.api';
import { getTreatmentApi } from '@fe/app/api/treatments.api';
import { getPatientByIdApi } from '@fe/app/api/patients.api';
import { addMonths, addWeeks, formatDateStr } from './calendar.utils';
import { AppointmentStatus } from '@eyesup/contracts';
import type { AppointmentResponseDto, CalendarTreatmentDto, CreateAppointmentDto } from '@eyesup/contracts';
import PageMeta from '@fe/app/components/common/PageMeta';
import { useCreateAppointmentMutation, useUpdateAppointmentMutation, useDeleteAppointmentMutation } from '@fe/app/hooks/useAppointments';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { ROUTES } from '@fe/app/router/routes';

export const CalendarPage: React.FC = () => {
  const { t } = useTranslation('common');
  const navigate = useNavigate();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewType, setViewType] = useState<'month' | 'week' | 'year'>('month');
  const [selectedTreatmentTypeId, setSelectedTreatmentTypeId] = useState<number | 'all'>('all');

  const [searchParams, setSearchParams] = useSearchParams();

  // Modals state
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<AppointmentResponseDto | CalendarTreatmentDto | null>(null);
  const [editingAppointment, setEditingAppointment] = useState<AppointmentResponseDto | null>(null);
  const [isTreatmentEditorOpen, setIsTreatmentEditorOpen] = useState(false);
  const [treatmentInitialData, setTreatmentInitialData] = useState<TreatmentEditorProps['initialData'] | null>(null);
  const [wizardInitialData, setWizardInitialData] = useState<Partial<AppointmentResponseDto> | null>(null);

  // Synchronously initialize modal state from window.location.search to prevent flicker
  // This guarantees we read the URL even before React Router is fully ready
  const [isDetailOpen, setIsDetailOpen] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return !!(params.get('appointmentId') || params.get('treatmentId'));
  });

  const [selectedEventType, setSelectedEventType] = useState<'appointment' | 'treatment' | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('appointmentId')) return 'appointment';
    if (params.get('treatmentId')) return 'treatment';
    return null;
  });

  // Unified effect to sync state and fetch event data when URL changes
  useEffect(() => {
    const appointmentId = searchParams.get('appointmentId');
    const treatmentId = searchParams.get('treatmentId');

    // Case 1: No IDs in URL -> close modal
    if (!appointmentId && !treatmentId) {
      if (isDetailOpen) {
        setIsDetailOpen(false);
        setSelectedEvent(null);
        setSelectedEventType(null);
      }
      return;
    }

    // Case 2: IDs present -> ensure modal is open IMMEDIATELY, then fetch data
    if (appointmentId) {
      setIsDetailOpen(true);
      setSelectedEventType('appointment');
      
      // Only fetch if we don't already have the right event
      if (selectedEvent?.id !== Number(appointmentId) || selectedEventType !== 'appointment') {
        appointmentsApi.getAppointment(Number(appointmentId)).then((app) => {
          setCurrentDate(new Date(app.date));
          setSelectedEvent(app);
        }).catch(err => {
          console.error('Error loading appointment from URL:', err);
          setIsDetailOpen(false);
        });
      }
    } else if (treatmentId) {
      setIsDetailOpen(true);
      setSelectedEventType('treatment');
      
      if (selectedEvent?.id !== Number(treatmentId) || selectedEventType !== 'treatment') {
        getTreatmentApi(Number(treatmentId)).then(async (tr) => {
          if (tr.date) setCurrentDate(new Date(tr.date));
          
          try {
            const patient = await getPatientByIdApi(tr.patientId.toString());
            setSelectedEvent({
              ...tr,
              patientName: patient.name,
              patientSurname: patient.surname,
            } as unknown as CalendarTreatmentDto);
          } catch (err) {
            console.error('Error loading patient for treatment from URL:', err);
            setSelectedEvent(tr as unknown as CalendarTreatmentDto);
          }
        }).catch(err => {
          console.error('Error loading treatment from URL:', err);
          setIsDetailOpen(false);
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const createMutation = useCreateAppointmentMutation();
  const updateMutation = useUpdateAppointmentMutation();
  const deleteMutation = useDeleteAppointmentMutation();

  // Load treatment types for filter dropdown
  const { data: treatmentTypesData } = useTreatmentTypes();
  const treatmentTypes = useMemo(() => {
    return treatmentTypesData?.pages.flatMap((p) => p.data) || [];
  }, [treatmentTypesData]);

  // Calcola le date per la query API in base alla vista e alla data corrente
  const dateRange = useMemo(() => {
    const year = currentDate.getFullYear();
    if (viewType === 'year') {
      const start = new Date(year, 0, 1);
      const end = new Date(year, 11, 31);
      return { from: formatDateStr(start), to: formatDateStr(end) };
    }
    const month = currentDate.getMonth();
    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 0);

    const from = formatDateStr(start);
    const to = formatDateStr(end);
    return { from, to };
  }, [currentDate, viewType]);

  const { data: calendarData, isLoading } = useCalendarQuery(dateRange.from, dateRange.to);

  // Local filtering by treatment type
  const filteredAppointments = useMemo(() => {
    const apps = calendarData?.appointments || [];
    if (selectedTreatmentTypeId === 'all') return apps;
    return apps.filter((app) => app.typeId === selectedTreatmentTypeId);
  }, [calendarData?.appointments, selectedTreatmentTypeId]);

  const filteredTreatments = useMemo(() => {
    const trts = calendarData?.treatments || [];
    if (selectedTreatmentTypeId === 'all') return trts;
    return trts.filter((trt) => trt.typeId === selectedTreatmentTypeId);
  }, [calendarData?.treatments, selectedTreatmentTypeId]);

  const handlePrev = () => {
    if (viewType === 'year') {
      setCurrentDate(prev => addMonths(prev, -12));
    } else if (viewType === 'month') {
      setCurrentDate(prev => addMonths(prev, -1));
    } else {
      setCurrentDate(prev => addWeeks(prev, -1));
    }
  };

  const handleNext = () => {
    if (viewType === 'year') {
      setCurrentDate(prev => addMonths(prev, 12));
    } else if (viewType === 'month') {
      setCurrentDate(prev => addMonths(prev, 1));
    } else {
      setCurrentDate(prev => addWeeks(prev, 1));
    }
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handleDayClick = (date: Date) => {
    // When clicking a day on the month view, switch to week view focused on that week
    setCurrentDate(date);
    setViewType('week');
  };

  const handleNewAppointment = () => {
    navigate(ROUTES.CALENDAR_NEW_PLAN);
  };

  const handleEventClick = (event: AppointmentResponseDto | CalendarTreatmentDto, type: 'appointment' | 'treatment') => {
    setSelectedEvent(event);
    setSelectedEventType(type);
    setIsDetailOpen(true);

    // Update URL
    const newParams = new URLSearchParams(searchParams);
    if (type === 'appointment') {
      newParams.set('appointmentId', event.id.toString());
      newParams.delete('treatmentId');
    } else {
      newParams.set('treatmentId', event.id.toString());
      newParams.delete('appointmentId');
    }
    setSearchParams(newParams);
  };

  const handleCloseDetail = () => {
    setIsDetailOpen(false);
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('appointmentId');
    newParams.delete('treatmentId');
    setSearchParams(newParams);
  };

  const handleSaveWizard = (data: CreateAppointmentDto) => {
    if (editingAppointment) {
      updateMutation.mutate(
        { id: editingAppointment.id, data },
        {
          onSuccess: () => {
            notifyHelper.success(t('common:success', 'Successo'), t('calendar.appointmentUpdated', 'Appuntamento aggiornato con successo'));
            setIsWizardOpen(false);
            setEditingAppointment(null);
          },
          onError: () => {
             notifyHelper.error(t('common:error', 'Errore'), t('calendar.updateError', 'Errore durante l\'aggiornamento dell\'appuntamento'));
          }
        }
      );
    } else {
      createMutation.mutate(data, {
        onSuccess: () => {
          notifyHelper.success(t('common:success', 'Successo'), t('calendar.appointmentCreated', 'Appuntamento creato con successo'));
          setIsWizardOpen(false);
        },
        onError: () => {
           notifyHelper.error(t('common:error', 'Errore'), t('calendar.createError', 'Errore durante la creazione dell\'appuntamento'));
        }
      });
    }
  };

  return (
    <>
      <PageMeta
        title={`${t('calendar.title', 'Calendario')} | EyesUp`}
        description={t('calendar.description', 'Gestione appuntamenti')}
      />
      <div className="mx-auto max-w-screen-2xl">
        <CalendarHeader
          currentDate={currentDate}
          viewType={viewType}
          onViewChange={setViewType}
          onPrev={handlePrev}
          onNext={handleNext}
          onToday={handleToday}
          onNewAppointment={handleNewAppointment}
          treatmentTypes={treatmentTypes}
          selectedTreatmentTypeId={selectedTreatmentTypeId}
          onTreatmentTypeChange={setSelectedTreatmentTypeId}
        />

        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          </div>
        ) : viewType === 'year' ? (
          <CalendarYearView
            currentDate={currentDate}
            appointments={filteredAppointments}
            treatments={filteredTreatments}
            onDayClick={(date) => {
              setCurrentDate(date);
              setViewType('week');
            }}
          />
        ) : viewType === 'month' ? (
          <CalendarMonthView
            currentDate={currentDate}
            appointments={filteredAppointments}
            treatments={filteredTreatments}
            onDayClick={handleDayClick}
          />
        ) : (
          <CalendarWeekView
            currentDate={currentDate}
            appointments={filteredAppointments}
            treatments={filteredTreatments}
            onEventClick={handleEventClick}
          />
        )}
      </div>

      <CreateAppointmentWizard
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onSave={handleSaveWizard}
        initialData={editingAppointment || wizardInitialData}
      />

      {isTreatmentEditorOpen && selectedEvent && (
        <TreatmentEditor
          isOpen={isTreatmentEditorOpen}
          onClose={() => setIsTreatmentEditorOpen(false)}
          patientId={selectedEvent.patientId}
          initialData={treatmentInitialData || undefined}
          onSuccess={(treatment) => {
            if (selectedEventType === 'appointment' && selectedEvent) {
              updateMutation.mutate({
                id: (selectedEvent as AppointmentResponseDto).id,
                data: {
                  status: AppointmentStatus.COMPLETED,
                  treatmentId: treatment.id,
                },
              });
            }
          }}
        />
      )}

      {selectedEventType === 'appointment' && (
        <AppointmentDetailModal
          isOpen={isDetailOpen}
          onClose={handleCloseDetail}
          event={selectedEvent as AppointmentResponseDto}
          onEdit={(app: AppointmentResponseDto) => {
            setIsDetailOpen(false);
            setEditingAppointment(app);
            setWizardInitialData(null);
            setIsWizardOpen(true);
          }}
          onRegisterTreatment={(app) => {
            setIsDetailOpen(false);
            setTreatmentInitialData({
              date: new Date(app.date),
              eye: app.eye,
              typeId: app.typeId,
              treatmentTypeName: app.treatmentTypeName || undefined,
              drugId: app.drugId?.toString() || null,
              drugName: app.drugName || undefined,
            });
            setIsTreatmentEditorOpen(true);
          }}
          onCancel={(app) => {
            updateMutation.mutate({ id: app.id, data: { status: AppointmentStatus.CANCELLED } }, {
              onSuccess: () => {
                 notifyHelper.success(t('common:success', 'Successo'), t('calendar.appointmentCancelled', 'Appuntamento annullato'));
                 setIsDetailOpen(false);
              },
              onError: () => {
                 notifyHelper.error(t('common:error', 'Errore'), t('calendar.cancelError', 'Errore durante l\'annullamento'));
              }
            });
          }}
          onDelete={(app) => {
            deleteMutation.mutate(app.id, {
              onSuccess: () => {
                 notifyHelper.success(t('common:success', 'Successo'), t('calendar.appointmentDeleted', 'Appuntamento eliminato'));
                 setIsDetailOpen(false);
              },
              onError: () => {
                 notifyHelper.error(t('common:error', 'Errore'), t('calendar.deleteError', 'Errore durante l\'eliminazione'));
              }
            });
          }}
        />
      )}

      {selectedEventType === 'treatment' && (
        <TreatmentDetailModal
          isOpen={isDetailOpen}
          onClose={handleCloseDetail}
          event={selectedEvent as CalendarTreatmentDto}
          onScheduleNext={(date, eye, typeId, treatmentTypeName, drugId, drugName, timeSlot) => {
            // Apre il wizard con data e occhio preimpostati, se necessario
            setEditingAppointment(null);
            setWizardInitialData({
              date: formatDateStr(date),
              eye,
              patientId: selectedEvent?.patientId,
              patientName: selectedEvent?.patientName,
              patientSurname: selectedEvent?.patientSurname,
              typeId,
              treatmentTypeName,
              drugId,
              drugName,
              timeSlot,
            });
            setIsWizardOpen(true);
          }}
        />
      )}
    </>
  );
};
