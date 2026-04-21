import { useRef, useEffect, useMemo, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useTreatments } from '@fe/app/hooks/useTreatments';
import { InfiniteData } from '@tanstack/react-query';
import { Pagination, TreatmentResponseDto, TreatmentFileResponseDto } from '@eyesup/contracts';
import { SpinnerOne } from '@fe/app/components/ui/spinner/SpinnerOne';
import { RowSkeleton } from '@fe/app/helpers/ui/RowSkeleton';
import Badge from '@fe/app/components/ui/badge/Badge';
import { Modal } from '@fe/app/components/ui/modal';
import { deleteTreatmentApi } from '@fe/app/api/treatments.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { useQueryClient } from '@tanstack/react-query';
import { PillIcon, CalenderIcon, EyeIcon, FileIcon, TrashBinIcon, PencilIcon, CloseIcon, InfoIcon } from '@fe/app/icons';
import { getStorageUrl } from '@fe/app/api/http/axios';
import { useUploadStore } from '@fe/app/store/useUploadStore';

interface Props {
  patientId: number;
  onEdit?: (treatment: TreatmentResponseDto) => void;
}

export function PatientTreatmentsTab({ patientId, onEdit }: Props) {
  const { t } = useTranslation();
  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, error, refetch } = useTreatments({
    patientId,
  });

  const queryClient = useQueryClient();
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [treatmentToDelete, setTreatmentToDelete] = useState<TreatmentResponseDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const jobsMap = useUploadStore((state) => state.jobs);
  const uploadJobs = useMemo(
    () => Object.values(jobsMap).filter((j) => j.mode === 'treatment'),
    [jobsMap]
  );

  useEffect(() => {
    const hasNewlySuccessful = uploadJobs.some((j) => j.status === 'success');
    if (hasNewlySuccessful) {
      queryClient.invalidateQueries({ queryKey: ['treatments', patientId] });
      queryClient.invalidateQueries({ queryKey: ['treatmentFiles'] });
      useUploadStore.getState().clearCompleted();
    }
  }, [uploadJobs, queryClient, patientId]);

  // Lightbox state
  const [selectedImages, setSelectedImages] = useState<TreatmentFileResponseDto[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  const handleNext = useCallback(() => {
    if (selectedImageIndex === null || selectedImages.length <= 1) return;
    setSelectedImageIndex((prev) => (prev !== null && prev < selectedImages.length - 1 ? prev + 1 : 0));
  }, [selectedImageIndex, selectedImages.length]);

  const handlePrev = useCallback(() => {
    if (selectedImageIndex === null || selectedImages.length <= 1) return;
    setSelectedImageIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : selectedImages.length - 1));
  }, [selectedImageIndex, selectedImages.length]);

  // Keyboard navigation for Lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedImageIndex === null) return;
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'Escape') setSelectedImageIndex(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedImageIndex, handleNext, handlePrev]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX.current - touchEndX;

    if (Math.abs(diff) > 50) {
      if (diff > 0) handleNext();
      else handlePrev();
    }
    touchStartX.current = null;
  };

  const handleDeleteTreatment = async () => {
    if (!treatmentToDelete) return;

    setIsDeleting(true);
    try {
      await deleteTreatmentApi(treatmentToDelete.id);
      notifyHelper.success(
        t('common:success', 'Successo'),
        t('patients:treatments.deleteSuccess'),
      );
      queryClient.invalidateQueries({ queryKey: ['treatments', patientId] });
      setIsDeleteModalOpen(false);
      setTreatmentToDelete(null);
    } catch (e) {
      console.error(e);
      notifyHelper.error(
        t('common:error', 'Errore'),
        t('patients:treatments.deleteError'),
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const groupedTreatments = useMemo(() => {
    const pages = (data as InfiniteData<Pagination<TreatmentResponseDto>> | undefined)?.pages ?? [];
    const flatTreatments = pages.flatMap((p) => p.data);

    const seenIds = new Set();
    const uniqueTreatments = flatTreatments.filter((t) => {
      if (seenIds.has(t.id)) return false;
      seenIds.add(t.id);
      return true;
    });

    const groups: { [year: string]: TreatmentResponseDto[] } = {};
    uniqueTreatments.forEach((treatment) => {
      const dateString = treatment.date || treatment.createdAt;
      const year = new Date(dateString).getFullYear().toString();
      if (!groups[year]) groups[year] = [];
      groups[year].push(treatment);
    });

    return Object.entries(groups).sort(([yearA], [yearB]) => parseInt(yearB) - parseInt(yearA));
  }, [data]);

  const hasTreatments = groupedTreatments.length > 0;

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage().then();
        }
      },
      { root: null, rootMargin: '0px 0px 400px 0px', threshold: 0 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <SpinnerOne />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-red-100 bg-red-50 p-10 text-center dark:border-red-900/20 dark:bg-red-900/10">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/20">
          <svg className="h-6 w-6 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h4 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">{t('error')}</h4>
        <p className="mb-6 text-gray-500 dark:text-gray-400">{error.message}</p>
        <button onClick={() => refetch()} className="rounded-xl bg-red-600 px-6 py-2 text-sm font-bold text-white transition-colors hover:bg-red-700">
          {t('retry')}
        </button>
      </div>
    );
  }

  if (!hasTreatments) {
    return (
      <div className="rounded-3xl border-2 border-dashed border-gray-200 bg-gray-50/30 p-16 text-center dark:border-gray-800 dark:bg-gray-900/20">
        <div className="mb-4 text-gray-300 dark:text-gray-700">
          <CalenderIcon className="mx-auto h-16 w-16 opacity-20" />
        </div>
        <h3 className="mb-1 text-xl font-bold text-gray-900 dark:text-white">
          {t('patients:treatments.noTreatments')}
        </h3>
        <p className="text-gray-500 dark:text-gray-400">
          {t('patients:treatments.noTreatmentsInfo')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {groupedTreatments.map(([year, treatments]) => (
        <div key={year} className="relative">
          <div className="sticky top-16 z-10 mb-6 flex items-center gap-4 bg-gray-50/80 py-4 backdrop-blur-md lg:top-[72px] dark:bg-gray-900/80">
            <h3 className="text-3xl font-black tracking-tighter text-gray-900 dark:text-white">{year}</h3>
            <div className="h-px flex-1 bg-linear-to-r from-gray-300 to-transparent dark:from-gray-700"></div>
            <Badge variant="light" color="info" className="font-bold lowercase">
              {treatments.length} {treatments.length === 1 ? t('treatment', 'trattamento') : t('treatments', 'trattamenti')}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {treatments.map((treatment) => {
              const dateString = treatment.date || treatment.createdAt;
              const dateObj = new Date(dateString);
              const day = dateObj.getDate();
              const month = dateObj.toLocaleString('default', { month: 'short' });
              const weekday = dateObj.toLocaleString('default', { weekday: 'long' });

              const sortedFiles = [...(treatment.files || [])].sort((a, b) => {
                const timeDiff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                return timeDiff !== 0 ? timeDiff : a.id - b.id;
              });
              const images = sortedFiles.filter(f => f.type === 'image' || f.mimetype?.startsWith('image/'));
              const documents = sortedFiles.filter(f => f.type === 'file' || (!f.mimetype?.startsWith('image/') && f.type !== 'image'));

              return (
                <div
                  key={treatment.id}
                  className="group hover:border-brand-200 hover:shadow-brand-500/5 dark:hover:border-brand-500/30 relative flex flex-col gap-6 rounded-4xl border border-gray-100 bg-white p-6 transition-all duration-300 hover:shadow-2xl dark:border-gray-800 dark:bg-gray-800/40"
                >
                  {/* Card Header */}
                  <div className="flex flex-col gap-4 border-b border-gray-300/40 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-gray-700/60">
                    <div className="flex items-center gap-4">
                      {/* Date mini-box */}
                      <div className="bg-brand-50 dark:bg-brand-500/10 border-brand-100 dark:border-brand-500/20 group-hover:bg-brand-500 group-hover:border-brand-500 flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border shadow-sm transition-all duration-300">
                        <span className="text-brand-600 dark:text-brand-400 text-[11px] leading-none font-black tracking-widest uppercase transition-colors duration-300 group-hover:text-white">
                          {month}
                        </span>
                        <span className="mt-1 text-2xl leading-none font-black text-gray-900 transition-colors duration-300 group-hover:text-white dark:text-white">
                          {day}
                        </span>
                      </div>

                      <div className="flex flex-col justify-center gap-1.5">
                        <h4 className="group-hover:text-brand-600 dark:group-hover:text-brand-400 font-bold text-gray-900 capitalize transition-colors dark:text-white">
                          {weekday}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                          <svg
                            className="h-3.5 w-3.5 shrink-0 text-gray-400"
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
                            {`${t('common:lastUpdate')}: `}
                            {`${new Date(treatment.updatedAt).toLocaleDateString()} ${t('common:at')} ${new Date(treatment.updatedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Actions (Moved to header) */}
                    <div className="flex shrink-0 items-center justify-end gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onEdit) onEdit(treatment);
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
                          setIsDeleteModalOpen(true);
                        }}
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-50 text-gray-400 transition-all hover:bg-red-50 hover:text-red-500 dark:bg-gray-900/50 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                        title={t('common:delete', 'Elimina')}
                      >
                        <TrashBinIcon className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  {/* Clinical Details */}
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {/* Generali */}
                    <div className="flex flex-col justify-between gap-5">
                      {/* Tipo */}

                      {treatment.treatmentType && (
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100/50 bg-blue-50/50 text-blue-500 shadow-sm dark:border-blue-500/20 dark:bg-blue-500/10">
                            <FileIcon className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-[10px] font-bold tracking-wider text-gray-400 uppercase dark:text-gray-500">
                              {t('common:type')}
                            </p>
                            <p className="font-bold text-gray-900 capitalize dark:text-white">
                              {treatment.treatmentType?.name ?? '-'}
                            </p>
                          </div>
                        </div>
                      )}

                      {treatment.typeDeleted && (
                        /* Tipo di trattamento eliminato: mostra snapshot + warning in tooltip */
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200/70 bg-amber-50/40 text-amber-500 shadow-sm dark:border-blue-500/20 dark:bg-blue-500/10">
                            <FileIcon className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-[10px] font-bold tracking-wider text-amber-500 uppercase dark:text-gray-500">
                              {t('common:type')}
                            </p>
                            <p className="font-bold text-gray-900 capitalize line-through decoration-amber-400/60 dark:text-white">
                              {treatment.treatmentTypeName}
                            </p>
                          </div>

                          <div className="group/info relative cursor-help text-amber-500 transition-colors hover:text-amber-600">
                            <InfoIcon className="h-4 w-4" />

                            {/* Info Tooltip */}
                            <div className="pointer-events-none absolute bottom-full left-1/2 z-300 mb-3 w-64 origin-bottom -translate-x-1/2 scale-0 transition-all duration-200 group-hover/info:scale-100">
                              <div className="rounded-2xl border border-white/10 bg-gray-900/95 p-4 text-[11px] leading-relaxed text-white shadow-2xl backdrop-blur-md dark:border-gray-700 dark:bg-gray-800/95 dark:text-gray-100">
                                {t('patients:treatments.typeTreatmentDeleteWarning')}
                                <div className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-r border-b border-white/10 bg-gray-900/95 dark:border-gray-700 dark:bg-gray-800/95"></div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Occhio */}
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-100/50 bg-indigo-50/50 text-indigo-500 shadow-sm dark:border-indigo-500/20 dark:bg-indigo-500/10">
                          <EyeIcon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold tracking-wider text-gray-400 uppercase dark:text-gray-500">
                            {t('common:eye')}
                          </p>
                          <p className="font-bold text-gray-900 capitalize dark:text-white">
                            {t(`common:${treatment.eye}EyeShort`, treatment.eye)}
                          </p>
                        </div>
                      </div>

                      {/* Surgeon */}
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-teal-100/50 bg-teal-50/50 text-teal-600 shadow-sm dark:border-teal-500/20 dark:bg-teal-500/10">
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                            />
                          </svg>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold tracking-wider text-gray-400 uppercase dark:text-gray-500">
                            {t('common:surgeon')}
                          </p>
                          <p className="truncate font-bold text-gray-900 dark:text-white">
                            {treatment.surgeon || '-'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Dettagli Farmaco */}
                    {treatment.drug ? (
                      <div className="border-brand-200/60 bg-brand-50/30 dark:border-brand-900/40 dark:bg-brand-500/5 flex flex-col gap-4 rounded-2xl border p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                          <h5 className="text-brand-600 dark:text-brand-400 text-[10px] font-bold tracking-widest uppercase">
                            {t('patients:treatments.drugDetails')}
                          </h5>
                          {(treatment.untreated || treatment.missing) && (
                            <Badge
                              variant="light"
                              color="success"
                              size="sm"
                              className="font-bold tracking-wide uppercase"
                            >
                              {treatment.untreated ? t('untreated', 'Non Trattato') : t('missing', 'Missing')}
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                            <PillIcon className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-brand-600 dark:text-brand-400 text-[10px] font-bold tracking-wider uppercase">
                              {t('common:drug')}
                            </p>
                            <p className="font-bold text-gray-900 dark:text-white">{treatment.drug.name}</p>
                          </div>
                        </div>

                        {(treatment.lot || treatment.expirationDate) && (
                          <div className="border-brand-100/50 dark:border-brand-900/30 mt-1 flex items-center justify-between gap-4 border-t pt-4">
                            {treatment.lot && (
                              <div>
                                <p className="text-[10px] font-bold tracking-wider text-gray-400 uppercase dark:text-gray-500">
                                  {t('common:lot')}
                                </p>
                                <p className="text-sm font-bold text-gray-900 dark:text-white">
                                  {treatment.lot}
                                </p>
                              </div>
                            )}
                            {treatment.expirationDate && (
                              <div
                                className={
                                  treatment.lot
                                    ? 'border-brand-100/50 dark:border-brand-900/50 border-l pl-4'
                                    : ''
                                }
                              >
                                <p className="text-[10px] font-bold tracking-wider text-gray-400 uppercase dark:text-gray-500">
                                  {t('common:expiration')}
                                </p>
                                <p className="text-sm font-bold text-gray-900 dark:text-white">
                                  {new Date(treatment.expirationDate).toLocaleDateString()}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : treatment.drugDeleted ? (
                      /* Farmaco eliminato: mostra snapshot + tracking info + warning in tooltip */
                      <div className="flex flex-col gap-4 rounded-2xl border border-amber-200/70 bg-amber-50/40 p-5 shadow-sm dark:border-amber-700/30 dark:bg-amber-500/5">
                        <div className="flex items-center justify-between">
                          <h5 className="text-[10px] font-bold tracking-widest text-amber-600 uppercase dark:text-amber-500">
                            {t('patients:treatments.drugDetails')}
                          </h5>
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="light"
                              color="warning"
                              size="sm"
                              className="font-bold tracking-wide uppercase"
                            >
                              {t('patients:treatments.drugDeleted')}
                            </Badge>

                            <div className="group/info relative cursor-help text-amber-500 transition-colors hover:text-amber-600">
                              <InfoIcon className="h-4 w-4" />

                              {/* Info Tooltip */}
                              <div className="pointer-events-none absolute right-0 bottom-full z-300 mb-3 w-64 origin-bottom-right scale-0 transition-all duration-200 group-hover/info:scale-100">
                                {/* Freccia (fissa sopra l'icona) */}
                                <div className="absolute right-2 -bottom-1.5 h-3 w-3 translate-x-1/2 rotate-45 border-r border-b border-white/10 bg-gray-900/95 dark:border-gray-700 dark:bg-gray-800/95"></div>

                                {/* Balloon (spostato a destra) */}
                                <div className="absolute -right-6 bottom-0 w-full rounded-2xl border border-white/10 bg-gray-900/95 p-4 text-[11px] leading-relaxed text-white shadow-2xl backdrop-blur-md dark:border-gray-700 dark:bg-gray-800/95 dark:text-gray-100">
                                  {t('patients:treatments.drugDeletedWarning')}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
                            <PillIcon className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-[10px] font-bold tracking-wider text-amber-600 uppercase dark:text-amber-500">
                              {t('common:drug')}
                            </p>
                            <p className="font-bold text-gray-700 line-through decoration-amber-400/60 dark:text-gray-300">
                              {treatment.drugName}
                            </p>
                            {treatment.drugBrand && (
                              <p className="text-xs text-gray-400 dark:text-gray-500">
                                {treatment.drugBrand}
                              </p>
                            )}
                          </div>
                        </div>

                        {(treatment.lot || treatment.expirationDate) && (
                          <div className="mt-1 flex items-center justify-between gap-4 border-t border-amber-200/40 pt-4 dark:border-amber-900/30">
                            {treatment.lot && (
                              <div>
                                <p className="text-[10px] font-bold tracking-wider text-gray-400 uppercase dark:text-gray-500">
                                  {t('common:lot')}
                                </p>
                                <p className="text-sm font-bold text-gray-900 dark:text-white">
                                  {treatment.lot}
                                </p>
                              </div>
                            )}
                            {treatment.expirationDate && (
                              <div
                                className={
                                  treatment.lot
                                    ? 'border-l border-amber-200/40 pl-4 dark:border-amber-900/30'
                                    : ''
                                }
                              >
                                <p className="text-[10px] font-bold tracking-wider text-gray-400 uppercase dark:text-gray-500">
                                  {t('common:expiration')}
                                </p>
                                <p className="text-sm font-bold text-gray-900 dark:text-white">
                                  {new Date(treatment.expirationDate).toLocaleDateString()}
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Note: Warning banner removed and replaced with info tooltip for cleaner clinical view */}
                      </div>
                    ) : (
                      <div className="flex min-h-[140px] flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-gray-200 bg-gray-50/20 p-5 text-center shadow-xs dark:border-gray-800/30 dark:bg-white/5">
                        {(treatment.untreated || treatment.missing) && (
                          <div className="mb-2">
                            <Badge
                              variant="light"
                              color="success"
                              size="sm"
                              className="font-bold tracking-wide uppercase"
                            >
                              {treatment.untreated ? t('untreated', 'Non Trattato') : t('missing', 'Missing')}
                            </Badge>
                          </div>
                        )}
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gray-100 text-gray-300 dark:bg-gray-800 dark:text-gray-700">
                          <PillIcon className="h-6 w-6 opacity-40" />
                        </div>
                        <div>
                          <p className="mb-1 text-[10px] font-bold tracking-widest text-gray-400 uppercase">
                            {t('patients:treatments.drugDetails')}
                          </p>
                          <p className="px-4 text-xs font-medium text-gray-500 italic">
                            {t('patients:treatments.noDrugPlaceholder')}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Medical Notes (only if present) */}
                  {(treatment.complications || treatment.notes) && (
                    <div className="flex flex-col gap-4">
                      {treatment.complications && (
                        <div className="rounded-2xl border border-red-200/60 bg-red-50/30 p-5 shadow-sm dark:border-red-900/30 dark:bg-red-500/5">
                          <p className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-widest text-red-500 uppercase">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500"></span>
                            {t('common:complications')}
                          </p>
                          <p className="text-sm leading-relaxed text-gray-600 italic dark:text-gray-300">
                            {treatment.complications}
                          </p>
                        </div>
                      )}
                      {treatment.notes && (
                        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 shadow-sm dark:border-gray-800 dark:bg-white/5">
                          <p className="mb-2 text-[10px] font-bold tracking-widest text-gray-400 uppercase dark:text-gray-500">
                            {t('common:clinicalNotes')}
                          </p>
                          <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                            {treatment.notes}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Attachments Section */}
                  {(images.length > 0 || documents.length > 0) && (
                    <div className="space-y-4">
                      <div className="relative flex items-center justify-center gap-3">
                        <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800"></div>
                        <div className="flex items-center gap-2 rounded-full border border-gray-100 bg-white px-4 py-1.5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                          <FileIcon className="text-brand-500 h-3.5 w-3.5" />
                          <span className="text-[10px] font-black tracking-widest text-gray-400 uppercase">
                            {t('common:attachments')}
                          </span>
                        </div>
                        <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800"></div>
                      </div>

                      <div className="flex flex-wrap gap-4">
                        {/* Images Gallery */}
                        {images.map((img, idx) => (
                          <div
                            key={img.id}
                            className="group hover:ring-brand-500/10 relative aspect-square h-20 w-20 cursor-pointer overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 shadow-sm transition-all hover:ring-4 dark:border-gray-800 dark:bg-gray-900"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedImages(images);
                              setSelectedImageIndex(idx);
                            }}
                          >
                            <img
                              src={getStorageUrl(img.path)}
                              alt={img.filename}
                              className="h-full w-full object-cover transition-transform duration-500 hover:scale-110"
                              loading="lazy"
                            />
                            <div className="hover:bg-brand-500/10 pointer-events-none absolute inset-0 transition-colors duration-300" />
                          </div>
                        ))}

                        {/* Documents List */}
                        {documents.map((doc) => (
                          <a
                            key={doc.id}
                            href={getStorageUrl(doc.path)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="group hover:border-brand-300 hover:bg-brand-50 dark:hover:border-brand-400 dark:hover:bg-brand-500/10 flex h-20 items-center gap-4 rounded-2xl border border-gray-200 bg-white px-4 shadow-sm transition-all dark:border-gray-800 dark:bg-gray-900"
                          >
                            <div className="group-hover:bg-brand-100 group-hover:text-brand-600 dark:group-hover:bg-brand-500/20 dark:group-hover:text-brand-400 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-gray-400 transition-colors dark:bg-gray-800 dark:text-gray-500">
                              <FileIcon className="h-5 w-5" />
                            </div>
                            <div className="max-w-[120px] overflow-hidden">
                              <p className="truncate text-xs font-bold text-gray-900 dark:text-white">
                                {doc.filename}
                              </p>
                              {doc.size && (
                                <p className="text-[10px] text-gray-500">{(doc.size / 1024).toFixed(1)} KB</p>
                              )}
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* Confirmation Modal */}
      <Modal showCloseButton={false} isOpen={isDeleteModalOpen} onClose={() => !isDeleting && setIsDeleteModalOpen(false)} className="m-4 max-w-[500px]">
        <div className="p-10">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 dark:bg-red-500/10">
            <TrashBinIcon className="h-8 w-8 text-red-500" />
          </div>
          <h3 className="mb-2 text-center text-2xl font-black text-gray-900 dark:text-white">
            {t('patients:treatments.deleteConfirmTitle', 'Elimina Trattamento')}
          </h3>
          <p className="mb-8 text-center text-sm leading-relaxed text-gray-500 dark:text-gray-400">
            {t('patients:treatments.deleteConfirmText', 'Sei sicuro di voler eliminare questo trattamento? Questa azione non può essere annullata.')}
          </p>
          <div className="flex gap-4">
            <button
              className="w-full rounded-2xl border border-gray-200 py-4 text-sm font-bold text-gray-500 transition-all hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
              onClick={() => setIsDeleteModalOpen(false)}
              disabled={isDeleting}
            >
              {t('common:no')}
            </button>
            <button
              className="w-full rounded-2xl bg-red-600 py-4 text-sm font-bold text-white shadow-lg shadow-red-500/20 transition-all hover:bg-red-700 disabled:opacity-50"
              onClick={handleDeleteTreatment}
              disabled={isDeleting}
            >
              {isDeleting ? t('common:deleting', 'Eliminazione...') : t('common:yes')}
            </button>
          </div>
        </div>
      </Modal>

      {/* Lightbox Modal */}
      {selectedImageIndex !== null && selectedImages[selectedImageIndex] && (
        <div
          className="animate-in fade-in fixed inset-0 z-100 flex items-center justify-center bg-gray-900/95 p-4 backdrop-blur-md transition-all duration-300"
          onClick={() => setSelectedImageIndex(null)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Close Button */}
          <button
            onClick={() => setSelectedImageIndex(null)}
            className="absolute top-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white backdrop-blur-md transition-all hover:scale-110 hover:bg-white/20 focus:outline-none"
          >
            <CloseIcon className="h-6 w-6" />
          </button>

          {/* Navigation Buttons (Desktop) */}
          {selectedImages.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrev();
                }}
                className="absolute left-6 z-50 hidden h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-white backdrop-blur-md transition-all hover:scale-110 hover:bg-white/20 focus:outline-none md:flex"
              >
                <svg className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleNext();
                }}
                className="absolute right-6 z-50 hidden h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-white backdrop-blur-md transition-all hover:scale-110 hover:bg-white/20 focus:outline-none md:flex"
              >
                <svg className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </>
          )}

          <div className="relative flex max-h-full max-w-6xl flex-col items-center gap-6">
            <div className="group relative">
              <img
                src={getStorageUrl(selectedImages[selectedImageIndex].path)}
                alt={t('preview')}
                className="max-h-[85vh] w-auto rounded-3xl object-contain shadow-[0_0_50px_rgba(0,0,0,0.5)] transition-all duration-300"
                onClick={(e) => e.stopPropagation()}
              />

              {/* Image Metadata */}
              <div className="absolute right-0 -bottom-20 left-0 flex items-center justify-center px-4 text-white/70">
                <div className="flex flex-col items-center">
                  <span className="text-lg font-black text-white">{selectedImages[selectedImageIndex].filename}</span>
                  <span className="text-xs font-bold tracking-[0.2em] uppercase opacity-50">
                    {selectedImageIndex + 1} / {selectedImages.length}
                  </span>
                </div>
              </div>
            </div>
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
