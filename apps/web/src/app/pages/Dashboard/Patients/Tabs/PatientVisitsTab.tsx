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
import { deleteVisitApi, updateVisitApi } from '@fe/app/api/visits.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { useQueryClient } from '@tanstack/react-query';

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

  const handleDeleteVisit = async () => {
    if (!visitToDelete) return;

    setIsDeleting(true);
    try {
      await deleteVisitApi(visitToDelete.id);
      notifyHelper.success(t('success', 'Successo'), t('patients:visit.deleteSuccess', 'Visita eliminata con successo'));
      queryClient.invalidateQueries({ queryKey: ['visits', patientId] });
      setIsDeleteModalOpen(false);
      setVisitToDelete(null);
    } catch (e) {
      console.error(e);
      notifyHelper.error(t('error', 'Errore'), t('patients:visit.deleteError', "Errore durante l'eliminazione della visita"));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCloseVisit = async () => {
    if (!visitToClose) return;

    setIsClosing(true);
    try {
      await updateVisitApi(String(visitToClose.id), { status: 'closed' });
      notifyHelper.success(t('success', 'Successo'), t('patients:visit.closeSuccess', 'Visita chiusa con successo'));
      queryClient.invalidateQueries({ queryKey: ['visits', patientId] });
      setIsCloseModalOpen(false);
      setVisitToClose(null);
    } catch (e) {
      console.error(e);
      notifyHelper.error(t('error', 'Errore'), t('patients:visit.closeError', 'Errore durante la chiusura della visita'));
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
    <div className="space-y-10">
      {groupedVisits.map(([year, visits]) => (
        <div key={year} className="relative">
          {/* Year Header */}
          <div className="sticky top-16 z-10 mb-4 flex items-center gap-4 bg-gray-50/80 py-3 backdrop-blur-md lg:top-[72px] dark:bg-gray-900/80">
            <h3 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white">{year}</h3>
            <div className="h-px flex-1 bg-linear-to-r from-gray-200 to-transparent dark:from-gray-800"></div>
            <Badge variant="light" color="info" className="font-bold lowercase">
              {visits.length} {visits.length === 1 ? t('visit') : t('visits')}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {visits.map((visit) => {
              const visitDate = new Date(visit.date);
              const day = visitDate.getDate();
              const month = visitDate.toLocaleString('default', { month: 'short' });
              const weekday = visitDate.toLocaleString('default', { weekday: 'long' });

              return (
                <div
                  key={visit.id}
                  className="group hover:shadow-brand-500/5 hover:border-brand-200 dark:hover:border-brand-500/30 relative cursor-pointer rounded-3xl border border-gray-100 bg-white p-5 transition-all duration-300 hover:shadow-xl dark:border-gray-800 dark:bg-gray-800/40"
                  onClick={() => {
                    navigate(`/patients/${patientId}/visits/${visit.id}`);
                  }}
                >
                  <div className="flex items-start gap-5">
                    {/* Date Box */}
                    <div className="bg-brand-50 dark:bg-brand-500/10 border-brand-100 dark:border-brand-500/20 group-hover:bg-brand-500 group-hover:border-brand-500 flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border transition-colors duration-300">
                      <span className="text-brand-600 dark:text-brand-400 mb-1 text-[11px] leading-none font-black tracking-widest uppercase group-hover:text-white">
                        {month}
                      </span>
                      <span className="text-brand-700 text-2xl leading-none font-black group-hover:text-white dark:text-white">
                        {day}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <h4 className="group-hover:text-brand-600 dark:group-hover:text-brand-400 font-bold text-gray-900 capitalize transition-colors dark:text-white">
                          {weekday}
                        </h4>
                        {visit.status && (
                          <Badge
                            size="sm"
                            variant="light"
                            color="info"
                            className={`text-[10px] font-black tracking-tighter uppercase ${visit.status === 'closed' ? 'text-red-500' : ''}`}
                          >
                            {t(visit.status)}
                          </Badge>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        {visit.createdBy && (
                          <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                            <svg className="h-3.5 w-3.5 shrink-0 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            <span>
                              {`${t('createdBy')}: `}<span className="font-semibold capitalize text-gray-600 dark:text-gray-300">{visit.createdBy}</span>
                              {` · ${new Date(visit.createdAt).toLocaleDateString()} ${t('at')} ${new Date(visit.createdAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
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
                            {visit.updatedBy && <span className="font-semibold capitalize text-gray-600 dark:text-gray-300">{visit.updatedBy} · </span>}
                            {`${new Date(visit.updatedAt).toLocaleDateString()} ${t('at')} ${new Date(visit.updatedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`}
                          </span>
                        </div>
                        {visit.status === 'closed' && visit.closedBy && (
                          <div className="flex items-center gap-2 text-xs text-red-400 dark:text-red-500">
                            <svg className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                            <span>
                              {`${t('closedBy')}: `}<span className="font-semibold capitalize">{visit.closedBy}</span>
                              {visit.closedAt && ` · ${new Date(visit.closedAt).toLocaleDateString()} ${t('at')} ${new Date(visit.closedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 self-center">
                      {visit.status === 'draft' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setVisitToClose(visit);
                            setIsCloseModalOpen(true);
                          }}
                          className="hover:bg-brand-50! hover:text-brand-600! hover:border-brand-200! flex h-10 w-10 items-center justify-center rounded-xl border border-gray-100 text-gray-400 transition-all dark:border-gray-800 dark:text-gray-500"
                          title={t('patients:visit.close', 'Chiudi Visita')}
                        >
                          <svg
                            className="h-5 w-5"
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
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setVisitToDelete(visit);
                          setIsDeleteModalOpen(true);
                        }}
                        className="hover:bg-error-50! hover:text-error-600! hover:border-error-200! flex h-10 w-10 items-center justify-center rounded-xl border border-gray-100 text-gray-400 transition-all dark:border-gray-800 dark:text-gray-500"
                        title={t('common:delete', 'Elimina')}
                      >
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 20 20"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M6.54142 3.7915C6.54142 2.54886 7.54878 1.5415 8.79142 1.5415H11.2081C12.4507 1.5415 13.4581 2.54886 13.4581 3.7915V4.0415H15.6252H16.666C17.0802 4.0415 17.416 4.37729 17.416 4.7915C17.416 5.20572 17.0802 5.5415 16.666 5.5415H16.3752V8.24638V13.2464V16.2082C16.3752 17.4508 15.3678 18.4582 14.1252 18.4582H5.87516C4.63252 18.4582 3.62516 17.4508 3.62516 16.2082V13.2464V8.24638V5.5415H3.3335C2.91928 5.5415 2.5835 5.20572 2.5835 4.7915C2.5835 4.37729 2.91928 4.0415 3.3335 4.0415H4.37516H6.54142V3.7915ZM14.8752 13.2464V8.24638V5.5415H13.4581H12.7081H7.29142H6.54142H5.12516V8.24638V13.2464V16.2082C5.12516 16.6224 5.46095 16.9582 5.87516 16.9582H14.1252C14.5394 16.9582 14.8752 16.6224 14.8752 16.2082V13.2464ZM8.04142 4.0415H11.9581V3.7915C11.9581 3.37729 11.6223 3.0415 11.2081 3.0415H8.79142C8.37721 3.0415 8.04142 3.37729 8.04142 3.7915V4.0415ZM8.3335 7.99984C8.74771 7.99984 9.0835 8.33562 9.0835 8.74984V13.7498C9.0835 14.1641 8.74771 14.4998 8.3335 14.4998C7.91928 14.4998 7.5835 14.1641 7.5835 13.7498V8.74984C7.5835 8.33562 7.91928 7.99984 8.3335 7.99984ZM12.4168 8.74984C12.4168 8.33562 12.081 7.99984 11.6668 7.99984C11.2526 7.99984 10.9168 8.33562 10.9168 8.74984V13.7498C10.9168 14.1641 11.2526 14.4998 11.6668 14.4998C12.081 14.4998 12.4168 14.1641 12.4168 13.7498V8.74984Z"
                            fill="currentColor"
                          />
                        </svg>
                      </button>

                      {/*<div className="group-hover:text-brand-500 group-hover:border-brand-200 dark:group-hover:border-brand-500/30 flex h-10 w-10 items-center justify-center rounded-full border border-gray-100 text-gray-300 transition-all dark:border-gray-800">*/}
                      {/*  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">*/}
                      {/*    <path*/}
                      {/*      strokeLinecap="round"*/}
                      {/*      strokeLinejoin="round"*/}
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
          <div className="mb-4 flex items-center justify-center h-12 w-12 rounded-full bg-red-50 mx-auto dark:bg-red-500/10">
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
              className="w-full justify-center bg-red-600 border-red-600 hover:bg-red-700 hover:border-red-700 text-white"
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
          <div className="mb-4 flex items-center justify-center h-12 w-12 rounded-full bg-brand-50 mx-auto dark:bg-brand-500/10">
            <svg
              className="h-6 w-6 text-brand-600 dark:text-brand-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h3 className="mb-2 text-center text-xl font-bold text-gray-900 dark:text-white">
            {t('patients:visit.closeConfirmTitle', 'Chiudi Visita')}
          </h3>
          <p className="mb-8 text-center text-sm text-gray-500 dark:text-gray-400">
            {t(
              'patients:visit.closeConfirmText',
              'Sei sicuro di voler chiudere questa visita? Lo stato cambierà in Chiuso e indicherà il tuo nome come l\'operatore che l\'ha chiusa. La visita rimarrà comunque modificabile.'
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
