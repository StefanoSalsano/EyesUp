import { useRef, useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useVisits } from '@fe/app/hooks/useVisits';
import { useTreatments, useDeleteTreatment } from '@fe/app/hooks/useTreatments';
import { useDiagnosticActivities, useDeleteDiagnosticActivity } from '@fe/app/hooks/useDiagnosticActivities';
import { InfiniteData, useQueryClient } from '@tanstack/react-query';
import {
  Pagination,
  VisitResponseDto,
  TreatmentResponseDto,
  TreatmentFileResponseDto,
  DiagnosticActivityResponseDto,
} from '@eyesup/contracts';
import { SpinnerOne } from '@fe/app/components/ui/spinner/SpinnerOne';
import { RowSkeleton } from '@fe/app/helpers/ui/RowSkeleton';
import Badge from '../../../../components/ui/badge/Badge';
import { Modal } from '@fe/app/components/ui/modal';
import Button from '../../../../components/ui/button/Button';
import { deleteVisitApi, updateVisitApi, getVisitByIdApi } from '@fe/app/api/visits.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { getValidationErrors } from '../VisitEditor';
import {
  TrashBinIcon,
  LockIcon,
  FileIcon,
  ImageIcon,
  PillIcon,
  EyeIcon,
  PencilIcon,
  CloseIcon,
} from '../../../../icons/index';
import { getStorageUrl } from '@fe/app/api/http/axios';
import { useUploadStore } from '@fe/app/store/useUploadStore';
import classNames from 'classnames';

export type DiagnosisResponseDto = DiagnosticActivityResponseDto;

interface Props {
  patientId: number;
  onEditTreatment?: (treatment: TreatmentResponseDto) => void;
  onEditDiagnosis?: (diagnosis: DiagnosisResponseDto) => void;
  onDeleteDiagnosis?: (diagnosis: DiagnosisResponseDto) => void;
}

type TimelineItem =
  | { type: 'visit'; data: VisitResponseDto; date: Date }
  | { type: 'treatment'; data: TreatmentResponseDto; date: Date }
  | { type: 'diagnosis'; data: DiagnosisResponseDto; date: Date };

export function PatientTimelineTab({ patientId, onEditTreatment, onEditDiagnosis, onDeleteDiagnosis }: Props) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Filters state
  const [filters, setFilters] = useState({
    visits: true,
    treatments: true,
    diagnoses: true,
  });

  // Fetch Hooks
  const visitsQuery = useVisits({ patientId });
  const treatmentsQuery = useTreatments({ patientId });
  const diagnosticsQuery = useDiagnosticActivities({ patientId });

  const isLoading = visitsQuery.isLoading || treatmentsQuery.isLoading || diagnosticsQuery.isLoading;
  const error = visitsQuery.error || treatmentsQuery.error || diagnosticsQuery.error;
  const isFetchingNextPage = visitsQuery.isFetchingNextPage || treatmentsQuery.isFetchingNextPage || diagnosticsQuery.isFetchingNextPage;
  const hasNextPage = visitsQuery.hasNextPage || treatmentsQuery.hasNextPage || diagnosticsQuery.hasNextPage;

  const fetchNextPage = useCallback(async () => {
    if (visitsQuery.hasNextPage && !visitsQuery.isFetchingNextPage) {
      await visitsQuery.fetchNextPage();
    }
    if (treatmentsQuery.hasNextPage && !treatmentsQuery.isFetchingNextPage) {
      await treatmentsQuery.fetchNextPage();
    }
    if (diagnosticsQuery.hasNextPage && !diagnosticsQuery.isFetchingNextPage) {
      await diagnosticsQuery.fetchNextPage();
    }
  }, [visitsQuery, treatmentsQuery, diagnosticsQuery]);

  // Upload Sync
  const jobsMap = useUploadStore((state) => state.jobs);
  const uploadJobs = useMemo(() => Object.values(jobsMap), [jobsMap]);

  useEffect(() => {
    const hasNewlySuccessful = uploadJobs.some((j) => j.status === 'success');
    if (hasNewlySuccessful) {
      queryClient.invalidateQueries({ queryKey: ['visits', patientId] });
      queryClient.invalidateQueries({ queryKey: ['treatments', patientId] });
      queryClient.invalidateQueries({ queryKey: ['treatmentFiles'] });
      queryClient.invalidateQueries({ queryKey: ['diagnostic-activities', patientId] });
      queryClient.invalidateQueries({ queryKey: ['diagnosticActivityFiles'] });
      useUploadStore.getState().clearCompleted();
    }
  }, [uploadJobs, queryClient, patientId]);

  // Modals state
  const [isDeleteVisitModalOpen, setIsDeleteVisitModalOpen] = useState(false);
  const [visitToDelete, setVisitToDelete] = useState<VisitResponseDto | null>(null);
  const [isDeletingVisit, setIsDeletingVisit] = useState(false);

  const [isCloseVisitModalOpen, setIsCloseVisitModalOpen] = useState(false);
  const [visitToClose, setVisitToClose] = useState<VisitResponseDto | null>(null);
  const [isClosingVisit, setIsClosingVisit] = useState(false);

  const [isDeleteTreatmentModalOpen, setIsDeleteTreatmentModalOpen] = useState(false);
  const [treatmentToDelete, setTreatmentToDelete] = useState<TreatmentResponseDto | null>(null);
  const deleteTreatment = useDeleteTreatment();

  const [isDeleteDiagnosisModalOpen, setIsDeleteDiagnosisModalOpen] = useState(false);
  const [diagnosisToDelete, setDiagnosisToDelete] = useState<DiagnosisResponseDto | null>(null);
  const deleteDiagnosis = useDeleteDiagnosticActivity();

  // Details Modal state (Notes and Complications)
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedTreatmentForDetails, setSelectedTreatmentForDetails] = useState<TreatmentResponseDto | null>(null);
  const [selectedDiagnosisForDetails, setSelectedDiagnosisForDetails] = useState<DiagnosisResponseDto | null>(null);

  // Lightbox state
  const [selectedImages, setSelectedImages] = useState<TreatmentFileResponseDto[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  // Helper for Lightbox
  const handleNextImage = useCallback(() => {
    if (selectedImageIndex === null || selectedImages.length <= 1) return;
    setSelectedImageIndex((prev) => (prev !== null && prev < selectedImages.length - 1 ? prev + 1 : 0));
  }, [selectedImageIndex, selectedImages.length]);

  const handlePrevImage = useCallback(() => {
    if (selectedImageIndex === null || selectedImages.length <= 1) return;
    setSelectedImageIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : selectedImages.length - 1));
  }, [selectedImageIndex, selectedImages.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedImageIndex === null) return;
      if (e.key === 'ArrowRight') handleNextImage();
      if (e.key === 'ArrowLeft') handlePrevImage();
      if (e.key === 'Escape') setSelectedImageIndex(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedImageIndex, handleNextImage, handlePrevImage]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        handleNextImage();
      } else {
        handlePrevImage();
      }
    }
    touchStartX.current = null;
  };

  // Actions
  const handleDeleteVisit = async () => {
    if (!visitToDelete) return;
    setIsDeletingVisit(true);
    try {
      await deleteVisitApi(visitToDelete.id);
      notifyHelper.success(
        t('success', 'Successo'),
        t('patients:visit.deleteSuccess', 'Visita eliminata con successo'),
      );
      queryClient.invalidateQueries({ queryKey: ['visits', patientId] });
      setIsDeleteVisitModalOpen(false);
      setVisitToDelete(null);
    } catch (e) {
      console.error(e);
      notifyHelper.error(
        t('error', 'Errore'),
        t('patients:visit.deleteError', "Errore durante l'eliminazione della visita"),
      );
    } finally {
      setIsDeletingVisit(false);
    }
  };

  const handleCloseVisit = async () => {
    if (!visitToClose) return;
    setIsClosingVisit(true);
    try {
      const detail = await getVisitByIdApi(String(visitToClose.id));
      const initVals: Record<string, string | number | boolean> = {};
      detail.values.forEach((v) => {
        const key = `${v.valueDefId}_${v.eye || 'none'}`;
        const hasMultiple = v.valBool != null && (v.valText != null || v.valNum != null);
        if (hasMultiple) {
          if (v.valBool != null) initVals[`${key}_bool`] = v.valBool;
          if (v.valText != null) initVals[`${key}_text`] = v.valText;
          if (v.valNum != null) initVals[`${key}_num`] = v.valNum;
          initVals[key] = v.valText ?? v.valNum ?? (v.valBool as boolean);
        } else {
          if (v.valBool != null) initVals[key] = v.valBool;
          if (v.valText != null) initVals[key] = v.valText;
          if (v.valNum != null) initVals[key] = v.valNum;
        }
      });

      const errors = getValidationErrors(detail.template.items, initVals);
      if (errors.missingValues.length > 0) {
        notifyHelper.error(
          t('patients:visit.missingRequiredTitle', 'Campi obbligatori mancanti'),
          t(
            'patients:visit.missingRequiredText',
            'Compila tutti i campi obbligatori prima di chiudere la visita.',
          ),
        );
        setIsClosingVisit(false);
        setIsCloseVisitModalOpen(false);
        return;
      }

      await updateVisitApi(String(visitToClose.id), { status: 'closed' });
      notifyHelper.success(
        t('success', 'Successo'),
        t('patients:visit.closeSuccess', 'Visita chiusa con successo'),
      );
      queryClient.invalidateQueries({ queryKey: ['visits', patientId] });
      setIsCloseVisitModalOpen(false);
      setVisitToClose(null);
    } catch (e) {
      console.error(e);
      notifyHelper.error(
        t('error', 'Errore'),
        t('patients:visit.closeError', 'Errore durante la chiusura della visita'),
      );
    } finally {
      setIsClosingVisit(false);
    }
  };

  const handleDeleteTreatment = async () => {
    if (!treatmentToDelete) return;
    try {
      await deleteTreatment.mutateAsync(treatmentToDelete.id);
      notifyHelper.success(t('common:success', 'Successo'), t('patients:treatments.deleteSuccess'));
      setIsDeleteTreatmentModalOpen(false);
      setTreatmentToDelete(null);
    } catch (e) {
      console.error(e);
      notifyHelper.error(t('common:error', 'Errore'), t('patients:treatments.deleteError'));
    }
  };

  const handleDeleteDiagnosis = async () => {
    if (!diagnosisToDelete) return;
    try {
      await deleteDiagnosis.mutateAsync(diagnosisToDelete.id);
      notifyHelper.success(t('common:success', 'Successo'), t('patients:diagnosticActivities.deleteSuccess', 'Attività diagnostica eliminata'));
      setIsDeleteDiagnosisModalOpen(false);
      setDiagnosisToDelete(null);
    } catch (e) {
      console.error(e);
      notifyHelper.error(t('common:error', 'Errore'), t('patients:diagnosticActivities.deleteError', 'Errore durante l\'eliminazione'));
    }
  };

  // Prepare Timeline Data
  const groupedItems = useMemo(() => {
    const items: TimelineItem[] = [];

    if (filters.visits) {
      const visitPages =
        (visitsQuery.data as InfiniteData<Pagination<VisitResponseDto>> | undefined)?.pages ?? [];
      visitPages
        .flatMap((p) => p.data)
        .forEach((v) => {
          items.push({ type: 'visit', data: v, date: new Date(v.date) });
        });
    }

    if (filters.treatments) {
      const treatmentPages =
        (treatmentsQuery.data as InfiniteData<Pagination<TreatmentResponseDto>> | undefined)?.pages ?? [];
      treatmentPages
        .flatMap((p) => p.data)
        .forEach((t) => {
          items.push({ type: 'treatment', data: t, date: new Date(t.date || t.createdAt) });
        });
    }

    if (filters.diagnoses) {
      const diagnosisPages =
        (diagnosticsQuery.data as InfiniteData<Pagination<DiagnosticActivityResponseDto>> | undefined)?.pages ?? [];
      diagnosisPages
        .flatMap((p) => p.data)
        .forEach((d) => {
          items.push({ type: 'diagnosis', data: d as DiagnosisResponseDto, date: new Date(d.date || d.createdAt) });
        });
    }

    // Deduplicate and Sort
    const seenMap = new Map<string, TimelineItem>();
    items.forEach((item) => {
      const id = item.type === 'diagnosis' ? 'temp' : (item.data as { id: number }).id;
      const key = `${item.type}-${id}`;
      if (!seenMap.has(key)) {
        seenMap.set(key, item);
      }
    });

    const uniqueItems = Array.from(seenMap.values());
    uniqueItems.sort((a, b) => b.date.getTime() - a.date.getTime());

    // Group by Year
    const groups: { [year: string]: TimelineItem[] } = {};
    uniqueItems.forEach((item) => {
      const year = item.date.getFullYear().toString();
      if (!groups[year]) groups[year] = [];
      groups[year].push(item);
    });

    return Object.entries(groups).sort(([yearA], [yearB]) => parseInt(yearB) - parseInt(yearA));
  }, [visitsQuery.data, treatmentsQuery.data, diagnosticsQuery.data, filters]);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { root: null, rootMargin: '0px 0px 400px 0px', threshold: 0 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading)
    return (
      <div className="flex justify-center py-12">
        <SpinnerOne />
      </div>
    );

  if (error) {
    return (
      <div className="rounded-3xl border border-red-100 bg-red-50 p-10 text-center dark:border-red-900/20 dark:bg-red-900/10">
        <h4 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">{t('error')}</h4>
        <p className="mb-6 text-gray-500 dark:text-gray-400">
          {(error as Error)?.message || 'Si è verificato un errore'}
        </p>
        <button
          onClick={() => {
            visitsQuery.refetch();
            treatmentsQuery.refetch();
          }}
          className="rounded-xl bg-red-600 px-6 py-2 text-sm font-bold text-white transition-colors hover:bg-red-700"
        >
          {t('retry')}
        </button>
      </div>
    );
  }

  // Render Item Helpers
  const renderVisit = (visit: VisitResponseDto) => {
    const visitDate = new Date(visit.date);
    const day = visitDate.getDate();
    const month = visitDate.toLocaleString('default', { month: 'short' });
    const weekday = visitDate.toLocaleString('default', { weekday: 'long' });

    return (
      <div
        key={`visit-${visit.id}`}
        className="group relative w-full cursor-pointer rounded-4xl border border-blue-500/25 bg-white p-6 transition-all duration-300 hover:border-blue-500 hover:shadow-2xl hover:shadow-blue-500/5 dark:border-blue-500/30 dark:bg-gray-800/40 dark:hover:border-blue-400"
        onClick={() => navigate(`/patients/${patientId}/visits/${visit.id}`)}
      >
        {/* Timeline Dot & Label */}
        <div className="absolute top-1/2 -translate-y-1/2 -left-[57px] md:-left-[73px] flex flex-col items-center gap-1.5 w-12 justify-center">
          <div className="h-4 w-4 rounded-full border-4 border-white bg-blue-500 shadow-sm dark:border-gray-900"></div>
          <span className="text-[7.5px] font-black tracking-widest text-blue-500 uppercase leading-none whitespace-nowrap bg-blue-50/50 px-1 py-0.5 rounded border border-blue-100/30 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/20">
            {t('common:visitShort', 'Visita')}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 shadow-sm transition-all duration-300 group-hover:border-blue-500 group-hover:bg-blue-500 dark:border-blue-500/20 dark:bg-blue-500/10">
              <span className="text-[11px] leading-none font-black tracking-widest text-blue-600 uppercase transition-colors duration-300 group-hover:text-white dark:text-blue-400">
                {month}
              </span>
              <span className="mt-1 text-2xl leading-none font-black text-gray-900 transition-colors duration-300 group-hover:text-white dark:text-white">
                {day}
              </span>
            </div>

            <div className="flex flex-col justify-center gap-1.5">
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-gray-900 capitalize transition-colors group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
                  {weekday}
                </h4>
                {visit.status && (
                  <Badge
                    size="sm"
                    variant="light"
                    color="info"
                    className={`text-[10px] font-bold tracking-wide uppercase ${visit.status === 'closed' ? 'text-red-500' : ''}`}
                  >
                    {t(visit.status)}
                  </Badge>
                )}
              </div>

              <div className="space-y-1.5 mt-1">
                {visit.createdBy && (
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <svg
                      className="h-3.5 w-3.5 shrink-0 text-gray-400 dark:text-gray-500"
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
                    <span>
                      {`${t('createdBy')}: `}
                      <span className="font-semibold text-gray-700 capitalize dark:text-gray-300">
                        {visit.createdBy}
                      </span>
                      {` · ${new Date(visit.createdAt).toLocaleDateString()} ${t('at')} ${new Date(visit.createdAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <svg
                    className="h-3.5 w-3.5 shrink-0 text-gray-400 dark:text-gray-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <span>
                    {`${t('lastUpdate')}: `}
                    {visit.updatedBy && (
                      <span className="font-semibold text-gray-700 capitalize dark:text-gray-300">
                        {visit.updatedBy} ·{' '}
                      </span>
                    )}
                    {`${new Date(visit.updatedAt).toLocaleDateString()} ${t('at')} ${new Date(visit.updatedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`}
                  </span>
                </div>
                {visit.status === 'closed' && visit.closedBy && (
                  <div className="flex items-center gap-2 text-xs text-red-500 dark:text-red-400 font-medium">
                    <svg
                      className="h-3.5 w-3.5 shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                    <span>
                      {`${t('closedBy')}: `}
                      <span className="font-semibold capitalize">{visit.closedBy}</span>
                      {visit.closedAt &&
                        ` · ${new Date(visit.closedAt).toLocaleDateString()} ${t('at')} ${new Date(visit.closedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3 self-center">
            {(visit.hasImages || visit.hasDocuments) && (
              <>
                <div className="flex items-center gap-2">
                  {visit.hasImages && (
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-50 text-brand-500 border border-brand-100/40 dark:bg-gray-900/50 dark:text-brand-400 dark:border-brand-900/20"
                      title={t('common:images', 'Immagini')}
                    >
                      <ImageIcon className="h-5 w-5" />
                    </div>
                  )}
                  {visit.hasDocuments && (
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-50 text-blue-500 border border-blue-100/40 dark:bg-gray-900/50 dark:text-blue-400 dark:border-blue-900/20"
                      title={t('common:documents', 'Documenti')}
                    >
                      <FileIcon className="h-5 w-5" />
                    </div>
                  )}
                </div>
                <div className="mx-1 h-8 w-px bg-gray-100 dark:bg-gray-800"></div>
              </>
            )}
            {visit.status === 'draft' && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setVisitToClose(visit);
                  setIsCloseVisitModalOpen(true);
                }}
                className="hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-900/20 dark:hover:text-brand-400 flex h-11 w-11 items-center justify-center rounded-xl bg-gray-50 text-gray-400 transition-all dark:bg-gray-900/50"
                title={t('patients:visit.close', 'Chiudi Visita')}
              >
                <LockIcon className="h-5 w-5" />
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setVisitToDelete(visit);
                setIsDeleteVisitModalOpen(true);
              }}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-50 text-gray-400 transition-all hover:bg-red-50 hover:text-red-500 dark:bg-gray-900/50 dark:hover:bg-red-900/20 dark:hover:text-red-400"
              title={t('common:delete', 'Elimina')}
            >
              <TrashBinIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderTreatment = (treatment: TreatmentResponseDto) => {
    const dateObj = new Date(treatment.date || treatment.createdAt);
    const day = dateObj.getDate();
    const month = dateObj.toLocaleString('default', { month: 'short' });

    const sortedFiles = [...(treatment.files || [])].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
    const images = sortedFiles.filter((f) => f.type === 'image' || f.mimetype?.startsWith('image/'));
    const documents = sortedFiles.filter(
      (f) => f.type === 'file' || (!f.mimetype?.startsWith('image/') && f.type !== 'image'),
    );

    return (
      <div
        key={`treatment-${treatment.id}`}
        className="group relative w-full rounded-4xl border border-teal-500/25 bg-white p-6 transition-all duration-300 hover:border-teal-500 hover:shadow-2xl hover:shadow-teal-500/5 dark:border-teal-500/30 dark:bg-gray-800/40 dark:hover:border-teal-400"
      >
        {/* Timeline Dot & Label */}
        <div className="absolute top-1/2 -translate-y-1/2 -left-[57px] md:-left-[73px] flex flex-col items-center gap-1.5 w-12 justify-center">
          <div className="h-4 w-4 rounded-full border-4 border-white bg-teal-500 shadow-sm dark:border-gray-900"></div>
          <span className="text-[7.5px] font-black tracking-widest text-teal-500 uppercase leading-none whitespace-nowrap bg-teal-50/50 px-1 py-0.5 rounded border border-teal-100/30 dark:bg-teal-950/40 dark:text-teal-400 dark:border-teal-900/20">
            {t('common:treatmentShort', 'TRATT.')}
          </span>
        </div>

        <div className="flex flex-col gap-4">
          {/* Main Content Area */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 items-start gap-4 sm:items-center">
              {/* Date Badge */}
              <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border border-teal-100 bg-teal-50 shadow-sm transition-all duration-300 group-hover:border-teal-500 group-hover:bg-teal-500 dark:border-teal-500/20 dark:bg-teal-500/10">
                <span className="text-[11px] leading-none font-black tracking-widest text-teal-600 uppercase transition-colors duration-300 group-hover:text-white dark:text-teal-400">
                  {month}
                </span>
                <span className="mt-1 text-2xl leading-none font-black text-gray-900 transition-colors duration-300 group-hover:text-white dark:text-white">
                  {day}
                </span>
              </div>

              {/* Title & Metadata Group */}
              <div className="flex flex-1 flex-col gap-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-bold text-gray-900 capitalize transition-colors group-hover:text-teal-600 dark:text-white dark:group-hover:text-teal-400">
                    {treatment.treatmentType?.name || t('common:treatment', 'Trattamento')}
                  </h4>

                  {/* Eye Badge */}
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50/80 px-2.5 py-0.5 text-xs font-semibold text-indigo-600 border border-indigo-100/50 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-900/30">
                    <EyeIcon className="h-3.5 w-3.5 shrink-0" />
                    {t(`common:${treatment.eye}EyeShort`, treatment.eye)}
                  </span>

                  {/* Drug Cluster (if present) */}
                  {treatment.drug && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50/80 px-2.5 py-0.5 text-xs font-semibold text-teal-600 border border-teal-100/50 dark:bg-teal-950/40 dark:text-teal-400 dark:border-teal-900/30">
                        <PillIcon className="h-3.5 w-3.5 shrink-0" />
                        {treatment.drug.name}
                      </span>
                      {treatment.lot && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-gray-500 bg-gray-50 dark:bg-gray-900/40 dark:text-gray-400 px-2 py-0.5 rounded-lg border border-gray-200/40 dark:border-gray-800/40">
                          <span className="font-semibold text-gray-400 text-[10px] uppercase tracking-wider">{t('common:lot', 'Lotto')}:</span>
                          <span className="font-medium text-gray-700 dark:text-gray-300">{treatment.lot}</span>
                        </span>
                      )}
                      {treatment.expirationDate && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-gray-500 bg-gray-50 dark:bg-gray-900/40 dark:text-gray-400 px-2 py-0.5 rounded-lg border border-gray-200/40 dark:border-gray-800/40">
                          <span className="font-semibold text-gray-400 text-[10px] uppercase tracking-wider">{t('common:expirationShort', 'Scad.')}:</span>
                          <span className="font-medium text-gray-700 dark:text-gray-300">
                            {isNaN(Date.parse(treatment.expirationDate)) ? treatment.expirationDate : new Date(treatment.expirationDate).toLocaleDateString()}
                          </span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5 mt-1">
                  {treatment.surgeon && (
                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <svg className="h-3.5 w-3.5 shrink-0 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span>
                        {t('common:surgeon')}: <strong className="font-semibold text-gray-700 capitalize dark:text-gray-300">{treatment.surgeon}</strong>
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <svg className="h-3.5 w-3.5 shrink-0 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>
                      {`${t('common:lastUpdate')}: ${new Date(treatment.updatedAt).toLocaleDateString()} ${t('at')} ${new Date(treatment.updatedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex shrink-0 items-center gap-3 self-center">
              {(treatment.complications || treatment.notes) && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedTreatmentForDetails(treatment);
                      setIsDetailsModalOpen(true);
                    }}
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-50 text-gray-400 transition-all hover:bg-teal-50 hover:text-teal-600 dark:bg-gray-900/50 dark:hover:bg-teal-900/20 dark:hover:text-teal-400"
                    title={t('common:details', 'Visualizza Dettagli')}
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </button>
                  <div className="mx-1 h-8 w-px bg-gray-100 dark:bg-gray-800"></div>
                </>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (onEditTreatment) onEditTreatment(treatment);
                }}
                className="hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-900/20 dark:hover:text-brand-400 flex h-11 w-11 items-center justify-center rounded-xl bg-gray-50 text-gray-400 transition-all dark:bg-gray-900/50"
                title={t('common:edit', 'Modifica')}
              >
                <PencilIcon className="h-5 w-5" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setTreatmentToDelete(treatment);
                  setIsDeleteTreatmentModalOpen(true);
                }}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-50 text-gray-400 transition-all hover:bg-red-50 hover:text-red-500 dark:bg-gray-900/50 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                title={t('common:delete', 'Elimina')}
              >
                <TrashBinIcon className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Attachments Section */}
          {(images.length > 0 || documents.length > 0) && (
            <div className="flex flex-wrap gap-2.5 border-t border-gray-100/60 pt-4 dark:border-gray-800/60">
              {images.map((img, idx) => (
                <div
                  key={img.id}
                  className="group/img hover:ring-brand-500/10 relative aspect-square h-12 w-12 cursor-pointer overflow-hidden rounded-xl border border-gray-200/80 bg-gray-50 shadow-sm transition-all hover:ring-4 dark:border-gray-800 dark:bg-gray-900"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedImages(images);
                    setSelectedImageIndex(idx);
                  }}
                >
                  <img
                    src={getStorageUrl(img.path)}
                    alt={img.filename}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover/img:scale-110"
                    loading="lazy"
                  />
                </div>
              ))}
              {documents.map((doc) => (
                <a
                  key={doc.id}
                  href={getStorageUrl(doc.path)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="group/doc hover:border-brand-300 hover:bg-brand-50 dark:hover:border-brand-400 dark:hover:bg-brand-500/10 flex h-12 items-center gap-2.5 rounded-xl border border-gray-200 bg-white px-3 shadow-sm transition-all dark:border-gray-800 dark:bg-gray-900"
                >
                  <FileIcon className="h-4 w-4 text-gray-400" />
                  <p className="max-w-[120px] truncate text-xs font-bold text-gray-700 dark:text-gray-300">
                    {doc.filename}
                  </p>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderDiagnosis = (diagnosis: DiagnosisResponseDto) => {
    const dateObj = new Date(diagnosis.date || diagnosis.createdAt);
    const day = dateObj.getDate();
    const month = dateObj.toLocaleString('default', { month: 'short' });

    const sortedFiles = [...(diagnosis.files || [])].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
    const images = sortedFiles.filter((f) => f.type === 'image' || f.mimetype?.startsWith('image/'));
    const documents = sortedFiles.filter(
      (f) => f.type === 'file' || (!f.mimetype?.startsWith('image/') && f.type !== 'image'),
    );

    return (
      <div
        key={`diagnosis-${diagnosis.id}`}
        className="group relative w-full rounded-4xl border border-purple-500/25 bg-white p-6 transition-all duration-300 hover:border-purple-500 hover:shadow-2xl hover:shadow-purple-500/5 dark:border-purple-500/30 dark:bg-gray-800/40 dark:hover:border-purple-400"
      >
        {/* Timeline Dot & Label */}
        <div className="absolute top-1/2 -translate-y-1/2 -left-[57px] md:-left-[73px] flex flex-col items-center gap-1.5 w-12 justify-center">
          <div className="h-4 w-4 rounded-full border-4 border-white bg-purple-500 shadow-sm dark:border-gray-900"></div>
          <span className="text-[7.5px] font-black tracking-widest text-purple-500 uppercase leading-none whitespace-nowrap bg-purple-50/50 px-1 py-0.5 rounded border border-purple-100/30 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-900/20">
            {t('common:diagnosisShort', 'DIAG.')}
          </span>
        </div>

        <div className="flex flex-col gap-4">
          {/* Main Content Area */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 items-start gap-4 sm:items-center">
              {/* Date Badge */}
              <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border border-purple-100 bg-purple-50 shadow-sm transition-all duration-300 group-hover:border-purple-500 group-hover:bg-purple-500 dark:border-purple-500/20 dark:bg-purple-500/10">
                <span className="text-[11px] leading-none font-black tracking-widest text-purple-600 uppercase transition-colors duration-300 group-hover:text-white dark:text-purple-400">
                  {month}
                </span>
                <span className="mt-1 text-2xl leading-none font-black text-gray-900 transition-colors duration-300 group-hover:text-white dark:text-white">
                  {day}
                </span>
              </div>

              {/* Title & Metadata Group */}
              <div className="flex flex-1 flex-col gap-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-bold text-gray-900 capitalize transition-colors group-hover:text-purple-600 dark:text-white dark:group-hover:text-purple-400">
                    {diagnosis.diagnosticType?.name || diagnosis.diagnosticTypeName || t('common:diagnosis', 'Diagnosi')}
                  </h4>

                  {/* Eye Badge */}
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50/80 px-2.5 py-0.5 text-xs font-semibold text-indigo-600 border border-indigo-100/50 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-900/30">
                    <EyeIcon className="h-3.5 w-3.5 shrink-0" />
                    {t(`common:${diagnosis.eye}EyeShort`, diagnosis.eye)}
                  </span>
                </div>

                <div className="space-y-1.5 mt-1">
                  {diagnosis.operator && (
                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <svg className="h-3.5 w-3.5 shrink-0 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span>
                        {t('common:operator', 'Operatore')}: <strong className="font-semibold text-gray-700 capitalize dark:text-gray-300">{diagnosis.operator}</strong>
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <svg className="h-3.5 w-3.5 shrink-0 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>
                      {`${t('common:lastUpdate')}: ${new Date(diagnosis.updatedAt).toLocaleDateString()} ${t('at')} ${new Date(diagnosis.updatedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex shrink-0 items-center gap-3 self-center">
              {diagnosis.report && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedDiagnosisForDetails(diagnosis);
                      setIsDetailsModalOpen(true);
                    }}
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-50 text-gray-400 transition-all hover:bg-purple-50 hover:text-purple-600 dark:bg-gray-900/50 dark:hover:bg-purple-900/20 dark:hover:text-purple-400"
                    title={t('common:details', 'Visualizza Dettagli')}
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </button>

                  {/* Conditional separator line */}
                  {(onEditDiagnosis || onDeleteDiagnosis) && (
                    <div className="mx-1 h-8 w-px bg-gray-100 dark:bg-gray-800" />
                  )}
                </>
              )}

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (onEditDiagnosis) {
                    onEditDiagnosis(diagnosis);
                  }
                }}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-50 text-gray-400 transition-all hover:bg-purple-50 hover:text-purple-600 dark:bg-gray-900/50 dark:hover:bg-purple-900/20 dark:hover:text-purple-400"
                title={t('common:edit', 'Modifica')}
              >
                <PencilIcon className="h-5 w-5" />
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (onDeleteDiagnosis) {
                    onDeleteDiagnosis(diagnosis);
                  } else {
                    setDiagnosisToDelete(diagnosis);
                    setIsDeleteDiagnosisModalOpen(true);
                  }
                }}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-50 text-gray-400 transition-all hover:bg-red-50 hover:text-red-500 dark:bg-gray-900/50 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                title={t('common:delete', 'Elimina')}
              >
                <TrashBinIcon className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Attachments Section */}
          {(images.length > 0 || documents.length > 0) && (
            <div className="flex flex-wrap gap-2.5 border-t border-gray-100/60 pt-4 dark:border-gray-800/60">
              {images.map((img, idx) => (
                <div
                  key={img.id}
                  className="group/img hover:ring-purple-500/10 relative aspect-square h-12 w-12 cursor-pointer overflow-hidden rounded-xl border border-gray-200/80 bg-gray-50 shadow-sm transition-all hover:ring-4 dark:border-gray-800 dark:bg-gray-900"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedImages(images);
                    setSelectedImageIndex(idx);
                  }}
                >
                  <img
                    src={getStorageUrl(img.path)}
                    alt={img.filename}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover/img:scale-110"
                    loading="lazy"
                  />
                </div>
              ))}
              {documents.map((doc) => (
                <a
                  key={doc.id}
                  href={getStorageUrl(doc.path)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="group/doc hover:border-purple-300 hover:bg-purple-50 dark:hover:border-purple-500/10 flex h-12 items-center gap-2.5 rounded-xl border border-gray-200 bg-white px-3 shadow-sm transition-all dark:border-gray-800 dark:bg-gray-900"
                >
                  <FileIcon className="h-4 w-4 text-gray-400" />
                  <p className="max-w-[120px] truncate text-xs font-bold text-gray-700 dark:text-gray-300">
                    {doc.filename}
                  </p>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Filter Header */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900/50">
        <span className="text-sm font-bold text-gray-500 dark:text-gray-400">
          {t('common:filters', 'Filtra per')}:
        </span>

        <button
          onClick={() => setFilters((f) => ({ ...f, visits: !f.visits }))}
          className={classNames(
            'flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition-all',
            filters.visits
              ? 'border-blue-500 bg-blue-50 text-blue-600 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-400'
              : 'border-gray-200 bg-white text-gray-400 hover:border-gray-300 hover:text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:hover:text-gray-300',
          )}
        >
          <div
            className={classNames(
              'h-2 w-2 rounded-full',
              filters.visits ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600',
            )}
          ></div>
          {t('visits', 'Visite')}
        </button>

        <button
          onClick={() => setFilters((f) => ({ ...f, treatments: !f.treatments }))}
          className={classNames(
            'flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition-all',
            filters.treatments
              ? 'border-teal-500 bg-teal-50 text-teal-600 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-400'
              : 'border-gray-200 bg-white text-gray-400 hover:border-gray-300 hover:text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:hover:text-gray-300',
          )}
        >
          <div
            className={classNames(
              'h-2 w-2 rounded-full',
              filters.treatments ? 'bg-teal-500' : 'bg-gray-300 dark:bg-gray-600',
            )}
          ></div>
          {t('treatments', 'Trattamenti')}
        </button>

        <button
          onClick={() => setFilters((f) => ({ ...f, diagnoses: !f.diagnoses }))}
          className={classNames(
            'flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition-all',
            filters.diagnoses
              ? 'border-purple-500 bg-purple-50 text-purple-600 dark:border-purple-500/30 dark:bg-purple-500/10 dark:text-purple-400'
              : 'border-gray-200 bg-white text-gray-400 hover:border-gray-300 hover:text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:hover:text-gray-300',
          )}
        >
          <div
            className={classNames(
              'h-2 w-2 rounded-full',
              filters.diagnoses ? 'bg-purple-500' : 'bg-gray-300 dark:bg-gray-600',
            )}
          ></div>
          {t('diagnoses', 'Diagnosi')}
        </button>
      </div>

      {groupedItems.length === 0 && !isLoading && (
        <div className="rounded-3xl border-2 border-dashed border-gray-200 bg-gray-50/30 p-16 text-center dark:border-gray-800 dark:bg-gray-900/20">
          <h3 className="mb-1 text-xl font-bold text-gray-900 dark:text-white">Nessuna attività trovata</h3>
          <p className="text-gray-500 dark:text-gray-400">
            Prova a modificare i filtri o aggiungi una nuova visita/trattamento.
          </p>
        </div>
      )}

      {/* Timeline Layout */}
      <div className="space-y-12 pt-4 pl-8 md:pl-12">
        <div className="relative border-l-2 border-dashed border-gray-200 pl-8 md:pl-12 dark:border-gray-700">
          {groupedItems.map(([year, items]) => (
            <div key={year} className="relative mb-12 last:mb-0">
              {/* Year Marker */}
              <div className="absolute -top-2 -left-[55px] z-10 rounded-full border border-gray-200 bg-gray-100 px-3 py-1 text-sm font-black tracking-widest text-gray-600 shadow-sm md:-left-[71px] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
                {year}
              </div>

              <div className="flex flex-col gap-8 pt-8">
                 {items.map((item) => {
                  const itemId = (item.data as { id: number }).id;
                  return (
                    <div key={`${item.type}-${itemId}`} className="relative w-full">
                      {item.type === 'visit' && renderVisit(item.data as VisitResponseDto)}
                      {item.type === 'treatment' && renderTreatment(item.data as TreatmentResponseDto)}
                      {item.type === 'diagnosis' && renderDiagnosis(item.data as DiagnosisResponseDto)}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modals for Visit */}
      <Modal
        showCloseButton={false}
        isOpen={isDeleteVisitModalOpen}
        onClose={() => !isDeletingVisit && setIsDeleteVisitModalOpen(false)}
        className="m-4 max-w-[500px]"
      >
        <div className="p-6">
          <h3 className="mb-2 text-center text-xl font-bold text-gray-900 dark:text-white">
            {t('patients:visit.deleteConfirmTitle', 'Elimina Visita')}
          </h3>
          <p className="mb-8 text-center text-sm text-gray-500 dark:text-gray-400">
            {t('patients:visit.deleteConfirmText', 'Sei sicuro di voler eliminare questa visita?')}
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-center"
              onClick={() => setIsDeleteVisitModalOpen(false)}
              disabled={isDeletingVisit}
            >
              {t('common:no', 'No')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="w-full justify-center border-red-600 bg-red-600 text-white"
              onClick={handleDeleteVisit}
              disabled={isDeletingVisit}
            >
              {t('common:yes', 'Si')}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        showCloseButton={false}
        isOpen={isCloseVisitModalOpen}
        onClose={() => !isClosingVisit && setIsCloseVisitModalOpen(false)}
        className="m-4 max-w-[500px]"
      >
        <div className="p-6">
          <h3 className="mb-2 text-center text-xl font-bold text-gray-900 dark:text-white">
            {t('patients:visit.closeConfirmTitle', 'Chiudi Visita')}
          </h3>
          <p className="mb-8 text-center text-sm text-gray-500 dark:text-gray-400">
            {t('patients:visit.closeConfirmText', 'Sei sicuro di voler chiudere questa visita?')}
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-center"
              onClick={() => setIsCloseVisitModalOpen(false)}
              disabled={isClosingVisit}
            >
              {t('common:cancel', 'Annulla')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="w-full justify-center"
              onClick={handleCloseVisit}
              disabled={isClosingVisit}
            >
              {t('common:confirm', 'Conferma')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal for Treatment */}
      <Modal
        showCloseButton={false}
        isOpen={isDeleteTreatmentModalOpen}
        onClose={() => !deleteTreatment.isPending && setIsDeleteTreatmentModalOpen(false)}
        className="m-4 max-w-[500px]"
      >
        <div className="p-6">
          <h3 className="mb-2 text-center text-xl font-bold text-gray-900 dark:text-white">
            {t('patients:treatments.deleteConfirmTitle', 'Elimina Trattamento')}
          </h3>
          <p className="mb-8 text-center text-sm text-gray-500 dark:text-gray-400">
            {t('patients:treatments.deleteConfirmText', 'Sei sicuro di voler eliminare questo trattamento?')}
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-center"
              onClick={() => setIsDeleteTreatmentModalOpen(false)}
              disabled={deleteTreatment.isPending}
            >
              {t('common:no', 'No')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="w-full justify-center border-red-600 bg-red-600 text-white"
              onClick={handleDeleteTreatment}
              disabled={deleteTreatment.isPending}
            >
              {t('common:yes', 'Si')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal for Diagnosis Delete */}
      <Modal
        showCloseButton={false}
        isOpen={isDeleteDiagnosisModalOpen}
        onClose={() => !deleteDiagnosis.isPending && setIsDeleteDiagnosisModalOpen(false)}
        className="m-4 max-w-[500px]"
      >
        <div className="p-6">
          <h3 className="mb-2 text-center text-xl font-bold text-gray-900 dark:text-white">
            {t('patients:diagnosticActivities.deleteConfirmTitle', 'Elimina Attività Diagnostica')}
          </h3>
          <p className="mb-8 text-center text-sm text-gray-500 dark:text-gray-400">
            {t('patients:diagnosticActivities.deleteConfirmText', 'Sei sicuro di voler eliminare questa attività diagnostica?')}
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-center"
              onClick={() => setIsDeleteDiagnosisModalOpen(false)}
              disabled={deleteDiagnosis.isPending}
            >
              {t('common:no', 'No')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="w-full justify-center border-red-600 bg-red-600 text-white"
              onClick={handleDeleteDiagnosis}
              disabled={deleteDiagnosis.isPending}
            >
              {t('common:yes', 'Si')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal for Treatment/Diagnosis Details (Notes and Complications) */}
      <Modal
        showCloseButton={true}
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedTreatmentForDetails(null);
          setSelectedDiagnosisForDetails(null);
        }}
        className="m-4 w-full max-w-[620px] rounded-4xl overflow-hidden shadow-2xl backdrop-blur-md"
      >
        <div className="flex flex-col max-h-[85vh] md:max-h-[80vh]">
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-gray-100 p-6 pb-4 dark:border-gray-800 shrink-0">
            {selectedDiagnosisForDetails ? (
              <>
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    {selectedDiagnosisForDetails?.diagnosticType?.name || selectedDiagnosisForDetails?.diagnosticTypeName || t('common:diagnosis', 'Dettagli Diagnosi')}
                  </h3>
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    {selectedDiagnosisForDetails?.date && new Date(selectedDiagnosisForDetails.date).toLocaleDateString()}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-400">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    {selectedTreatmentForDetails?.treatmentType?.name || t('common:treatment', 'Dettagli Trattamento')}
                  </h3>
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    {selectedTreatmentForDetails?.date && new Date(selectedTreatmentForDetails.date).toLocaleDateString()}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Scrollable Content Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 max-h-[50vh] scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-gray-700">
            {selectedDiagnosisForDetails ? (
              selectedDiagnosisForDetails.report ? (
                <div className="flex flex-col gap-2 rounded-3xl border border-purple-100/60 bg-purple-50/15 p-5 dark:border-purple-950/20 dark:bg-purple-950/5">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-purple-100 text-purple-600 dark:bg-purple-950 dark:text-purple-400">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <span className="text-[11px] font-black tracking-wider text-purple-700 uppercase dark:text-purple-400">
                      {t('common:report', 'Referto / Diagnosi')}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-purple-800 dark:text-purple-300 leading-relaxed wrap-break-word whitespace-pre-wrap">
                    {selectedDiagnosisForDetails.report}
                  </div>
                </div>
              ) : null
            ) : (
              <>
                {selectedTreatmentForDetails?.complications && (
                  <div className="flex flex-col gap-2 rounded-3xl border border-rose-100/50 bg-rose-50/20 p-5 dark:border-rose-950/20 dark:bg-rose-950/10">
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                      </div>
                      <span className="text-[11px] font-black tracking-wider text-rose-600 uppercase dark:text-rose-400">
                        {t('common:complications', 'Complicanze')}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-rose-700 dark:text-rose-300 leading-relaxed wrap-break-word whitespace-pre-wrap">
                      {selectedTreatmentForDetails.complications}
                    </div>
                  </div>
                )}

                {selectedTreatmentForDetails?.notes && (
                  <div className="flex flex-col gap-2 rounded-3xl border border-amber-100/60 bg-amber-50/15 p-5 dark:border-amber-950/20 dark:bg-amber-950/5">
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-100/70 text-amber-700 dark:bg-amber-950 dark:text-amber-400">
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </div>
                      <span className="text-[11px] font-black tracking-wider text-amber-700 uppercase dark:text-amber-400">
                        {t('common:notes', 'Note')}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-amber-800 dark:text-amber-300 leading-relaxed wrap-break-word whitespace-pre-wrap">
                      {selectedTreatmentForDetails.notes}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-gray-100 p-6 dark:border-gray-800 flex justify-end shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIsDetailsModalOpen(false);
                setSelectedTreatmentForDetails(null);
                setSelectedDiagnosisForDetails(null);
              }}
            >
              {t('common:close', 'Chiudi')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Lightbox Modal */}
      {selectedImageIndex !== null && selectedImages[selectedImageIndex] && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-gray-900/95 p-4 backdrop-blur-md transition-all duration-300"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <button
            onClick={() => setSelectedImageIndex(null)}
            className="absolute top-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white hover:scale-110"
          >
            <CloseIcon className="h-6 w-6" />
          </button>
          <div className="relative flex max-h-full max-w-6xl flex-col items-center gap-6">
            <img
              src={getStorageUrl(selectedImages[selectedImageIndex].path)}
              alt="Preview"
              className="max-h-[85vh] w-auto rounded-3xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

      {/* Infinite Scroll Loader */}
      {hasNextPage && (
        <div className="flex justify-center border-t border-gray-100 p-8 dark:border-gray-800">
          <div ref={sentinelRef} />
          {isFetchingNextPage && <RowSkeleton />}
        </div>
      )}
    </div>
  );
}
