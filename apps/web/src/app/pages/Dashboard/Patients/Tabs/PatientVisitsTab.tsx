import { useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useVisits } from '@fe/app/hooks/useVisits';
import { InfiniteData } from '@tanstack/react-query';
import { Pagination, VisitResponseDto } from '@eyesup/contracts';
import { SpinnerOne } from '@fe/app/components/ui/spinner/SpinnerOne';
import { RowSkeleton } from '@fe/app/helpers/ui/RowSkeleton';
import Badge from '@fe/app/components/ui/badge/Badge';
import { useState } from 'react';
import { Modal } from '@fe/app/components/ui/modal';
import Button from '@fe/app/components/ui/button/Button';
import { deleteVisitApi, updateVisitApi, getVisitByIdApi } from '@fe/app/api/visits.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { getValidationErrors } from '../VisitEditor';
import { useQueryClient } from '@tanstack/react-query';
import { TrashBinIcon, LockIcon, FileIcon, ImageIcon } from '@fe/app/icons';
import { useUploadStore } from '@fe/app/store/useUploadStore';

interface Props {
  patientId: number;
}

export function PatientVisitsTab({ patientId }: Props) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, error, refetch } = useVisits({
    patientId,
  });

  const queryClient = useQueryClient();
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [visitToDelete, setVisitToDelete] = useState<VisitResponseDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [visitToClose, setVisitToClose] = useState<VisitResponseDto | null>(null);
  const [isClosing, setIsClosing] = useState(false);

  const jobsMap = useUploadStore((state) => state.jobs);
  const uploadJobs = useMemo(
    () => Object.values(jobsMap).filter((j) => j.mode === 'visit'),
    [jobsMap],
  );

  useEffect(() => {
    const hasNewlySuccessful = uploadJobs.some((j) => j.status === 'success');
    if (hasNewlySuccessful) {
      queryClient.invalidateQueries({ queryKey: ['visits', patientId] });
      useUploadStore.getState().clearCompleted();
    }
  }, [uploadJobs, queryClient, patientId]);

  const handleDeleteVisit = async () => {
    if (!visitToDelete) return;

    setIsDeleting(true);
    try {
      await deleteVisitApi(visitToDelete.id);
      notifyHelper.success(
        t('success', 'Successo'),
        t('patients:visit.deleteSuccess', 'Visita eliminata con successo'),
      );
      queryClient.invalidateQueries({ queryKey: ['visits', patientId] });
      setIsDeleteModalOpen(false);
      setVisitToDelete(null);
    } catch (e) {
      console.error(e);
      notifyHelper.error(
        t('error', 'Errore'),
        t('patients:visit.deleteError', "Errore durante l'eliminazione della visita"),
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCloseVisit = async () => {
    if (!visitToClose) return;

    setIsClosing(true);
    try {
      // Validate mandatory fields before closing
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
          t('patients:visit.missingRequiredText', 'Compila tutti i campi obbligatori prima di chiudere la visita.')
        );
        setIsClosing(false);
        setIsCloseModalOpen(false);
        return;
      }

      await updateVisitApi(String(visitToClose.id), { status: 'closed' });
      notifyHelper.success(
        t('success', 'Successo'),
        t('patients:visit.closeSuccess', 'Visita chiusa con successo'),
      );
      queryClient.invalidateQueries({ queryKey: ['visits', patientId] });
      setIsCloseModalOpen(false);
      setVisitToClose(null);
    } catch (e) {
      console.error(e);
      notifyHelper.error(
        t('error', 'Errore'),
        t('patients:visit.closeError', 'Errore durante la chiusura della visita'),
      );
    } finally {
      setIsClosing(false);
    }
  };

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Flatten the pages and group by year
  const groupedVisits = useMemo(() => {
    const pages = (data as InfiniteData<Pagination<VisitResponseDto>> | undefined)?.pages ?? [];
    const flatVisits = pages.flatMap((p) => p.data);

    // Deduplicate visits by ID
    const seenIds = new Set();
    const uniqueVisits = flatVisits.filter((visit) => {
      if (seenIds.has(visit.id)) return false;
      seenIds.add(visit.id);
      return true;
    });

    const groups: { [year: string]: VisitResponseDto[] } = {};
    uniqueVisits.forEach((visit) => {
      const year = new Date(visit.date).getFullYear().toString();
      if (!groups[year]) groups[year] = [];
      groups[year].push(visit);
    });

    // Sort years descending
    return Object.entries(groups).sort(([yearA], [yearB]) => parseInt(yearB) - parseInt(yearA));
  }, [data]);

  const hasVisits = groupedVisits.length > 0;

  // Infinite scroll observer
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
          <svg
            className="h-6 w-6 text-red-600 dark:text-red-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <h4 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">{t('error')}</h4>
        <p className="mb-6 text-gray-500 dark:text-gray-400">{error.message}</p>
        <button
          onClick={() => refetch()}
          className="rounded-xl bg-red-600 px-6 py-2 text-sm font-bold text-white transition-colors hover:bg-red-700"
        >
          {t('retry')}
        </button>
      </div>
    );
  }

  if (!hasVisits) {
    return (
      <div className="rounded-3xl border-2 border-dashed border-gray-200 bg-gray-50/30 p-16 text-center dark:border-gray-800 dark:bg-gray-900/20">
        <div className="mb-4 text-gray-300 dark:text-gray-700">
          <svg className="mx-auto h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        </div>
        <h3 className="mb-1 text-xl font-bold text-gray-900 dark:text-white">
          {t('patients:page.noVisits')}
        </h3>
        <p className="text-gray-500 dark:text-gray-400">{t('patients:page.noVisits')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {groupedVisits.map(([year, visits]) => (
        <div key={year} className="relative">
          {/* Year Header */}
          <div className="sticky top-16 z-10 mb-6 flex items-center justify-between gap-4 bg-gray-50/80 py-4 backdrop-blur-md lg:top-[72px] dark:bg-gray-900/80">
            <h3 className="text-3xl font-black tracking-tighter text-gray-900 dark:text-white">{year}</h3>
            <div className="h-px flex-1 bg-linear-to-r from-gray-300 to-transparent dark:from-gray-700"></div>
            <Badge variant="light" color="info" className="font-bold lowercase">
              {visits.length} {visits.length === 1 ? t('visit') : t('visits')}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {visits.map((visit) => {
              const visitDate = new Date(visit.date);
              const day = visitDate.getDate();
              const month = visitDate.toLocaleString('default', { month: 'short' });
              const weekday = visitDate.toLocaleString('default', { weekday: 'long' });

              return (
                  <div
                    key={visit.id}
                    className="group relative cursor-pointer rounded-4xl border border-gray-100 bg-white p-6 transition-all duration-300 hover:border-brand-200 hover:shadow-2xl hover:shadow-brand-500/5 dark:border-gray-800 dark:bg-gray-800/40 dark:hover:border-brand-500/30"
                    onClick={() => {
                    navigate(`/patients/${patientId}/visits/${visit.id}`);
                  }}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      {/* Date Box */}
                      <div className="bg-brand-50 dark:bg-brand-500/10 border-brand-100 dark:border-brand-500/20 group-hover:bg-brand-500 group-hover:border-brand-500 flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border shadow-sm transition-all duration-300">
                        <span className="text-brand-600 dark:text-brand-400 group-hover:text-white text-[11px] font-black tracking-widest uppercase leading-none transition-colors duration-300">
                          {month}
                        </span>
                        <span className="text-2xl font-black text-gray-900 dark:text-white group-hover:text-white leading-none mt-1 transition-colors duration-300">
                          {day}
                        </span>
                      </div>

                      <div className="flex flex-col justify-center gap-1.5">
                        <div className="flex items-center gap-2">
                          <h4 className="group-hover:text-brand-600 dark:group-hover:text-brand-400 font-bold text-gray-900 capitalize transition-colors dark:text-white">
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

                        <div className="space-y-1.5">
                          {visit.createdBy && (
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
                                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                                />
                              </svg>
                              <span>
                                {`${t('createdBy')}: `}
                                <span className="font-semibold text-gray-600 capitalize dark:text-gray-300">
                                  {visit.createdBy}
                                </span>
                                {` · ${new Date(visit.createdAt).toLocaleDateString()} ${t('at')} ${new Date(visit.createdAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`}
                              </span>
                            </div>
                          )}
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
                              {`${t('lastUpdate')}: `}
                              {visit.updatedBy && (
                                <span className="font-semibold text-gray-600 capitalize dark:text-gray-300">
                                  {visit.updatedBy} ·{' '}
                                </span>
                              )}
                              {`${new Date(visit.updatedAt).toLocaleDateString()} ${t('at')} ${new Date(visit.updatedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`}
                            </span>
                          </div>
                          {visit.status === 'closed' && visit.closedBy && (
                            <div className="flex items-center gap-2 text-[11px] text-red-400 dark:text-red-500">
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
                      {/* Attachment Indicators */}
                      {(visit.hasImages || visit.hasDocuments) && (
                        <div className="flex items-center gap-1.5 mr-1">
                          {visit.hasImages && (
                            <div
                              className="bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 flex h-8 w-8 items-center justify-center rounded-lg"
                              title={t('patients:visit.hasImages', 'Contiene immagini')}
                            >
                              <ImageIcon className="h-4 w-4" />
                            </div>
                          )}
                          {visit.hasDocuments && (
                            <div
                              className="bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400 flex h-8 w-8 items-center justify-center rounded-lg"
                              title={t('patients:visit.hasDocuments', 'Contiene documenti')}
                            >
                              <FileIcon className="h-4 w-4" />
                            </div>
                          )}
                        </div>
                      )}

                      <div className="bg-gray-100 dark:bg-gray-800 h-8 w-[1px] mx-1"></div>
                      {visit.status === 'draft' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setVisitToClose(visit);
                            setIsCloseModalOpen(true);
                          }}
                          className="bg-gray-50 text-gray-400 hover:bg-brand-50 hover:text-brand-600 dark:bg-gray-900/50 dark:hover:bg-brand-900/20 dark:hover:text-brand-400 flex h-11 w-11 items-center justify-center rounded-xl transition-all"
                          title={t('patients:visit.close', 'Chiudi Visita')}
                        >
                          <LockIcon className="h-5 w-5" />
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setVisitToDelete(visit);
                          setIsDeleteModalOpen(true);
                        }}
                        className="bg-gray-50 text-gray-400 hover:bg-red-50 hover:text-red-500 dark:bg-gray-900/50 dark:hover:bg-red-900/20 dark:hover:text-red-400 flex h-11 w-11 items-center justify-center rounded-xl transition-all"
                        title={t('common:delete', 'Elimina')}
                      >
                        <TrashBinIcon className="h-5 w-5" />
                      </button>
                      {/*      strokeWidth={2.5}*/}
                      {/*      d="M9 5l7 7-7 7"*/}
                      {/*    />*/}
                      {/*  </svg>*/}
                      {/*</div>*/}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* Confirmation Modal */}
      <Modal
        showCloseButton={false}
        isOpen={isDeleteModalOpen}
        onClose={() => !isDeleting && setIsDeleteModalOpen(false)}
        className="m-4 max-w-[500px]"
      >
        <div className="p-6">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 dark:bg-red-500/10">
            <svg
              className="h-6 w-6 text-red-600 dark:text-red-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h3 className="mb-2 text-center text-xl font-bold text-gray-900 dark:text-white">
            {t('patients:visit.deleteConfirmTitle', 'Elimina Visita')}
          </h3>
          <p className="mb-8 text-center text-sm text-gray-500 dark:text-gray-400">
            {t(
              'patients:visit.deleteConfirmText',
              'Sei sicuro di voler eliminare questa visita? Tutte le informazioni, i valori e i file allegati verranno persi. Questa azione non può essere annullata.',
            )}
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-center"
              onClick={() => setIsDeleteModalOpen(false)}
              disabled={isDeleting}
            >
              {t('common:no', 'No')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="w-full justify-center border-red-600 bg-red-600 text-white hover:border-red-700 hover:bg-red-700"
              onClick={handleDeleteVisit}
              disabled={isDeleting}
            >
              {isDeleting ? t('common:deleting', 'Eliminazione...') : t('common:yes', 'Si')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Close Confirmation Modal */}
      <Modal
        showCloseButton={false}
        isOpen={isCloseModalOpen}
        onClose={() => !isClosing && setIsCloseModalOpen(false)}
        className="m-4 max-w-[500px]"
      >
        <div className="p-6">
          <div className="bg-brand-50 dark:bg-brand-500/10 mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full">
            <svg
              className="text-brand-600 dark:text-brand-400 h-6 w-6"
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
          </div>
          <h3 className="mb-2 text-center text-xl font-bold text-gray-900 dark:text-white">
            {t('patients:visit.closeConfirmTitle', 'Chiudi Visita')}
          </h3>
          <p className="mb-8 text-center text-sm text-gray-500 dark:text-gray-400">
            {t(
              'patients:visit.closeConfirmText',
              "Sei sicuro di voler chiudere questa visita? Lo stato cambierà in Chiuso e indicherà il tuo nome come l'operatore che l'ha chiusa. La visita rimarrà comunque modificabile.",
            )}
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-center"
              onClick={() => setIsCloseModalOpen(false)}
              disabled={isClosing}
            >
              {t('common:cancel', 'Annulla')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="w-full justify-center"
              onClick={handleCloseVisit}
              disabled={isClosing}
            >
              {isClosing ? t('common:closing', 'Chiusura...') : t('common:confirm', 'Conferma')}
            </Button>
          </div>
        </div>
      </Modal>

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
