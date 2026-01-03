import { useEffect, useMemo, useRef, useState } from 'react';
import { usePatients } from '../../../hooks/usePatients';
import { InfiniteData } from '@tanstack/react-query';
import { Pagination, PatientPublic } from '@eyesup/contracts';
import PageMeta from '../../../components/common/PageMeta';
import PageBreadcrumb from '../../../components/common/PageBreadCrumb';
import Button from '../../../components/ui/button/Button';
import { useNavigate } from 'react-router-dom';
import { useModal } from '../../../hooks/useModal';
import { Modal } from '../../../components/ui/modal';
import { deletePatientApi } from '../../../api/patients.api';
import { notifyHelper } from '../../../helpers/notify.helper';
import { queryClient } from '../../../api/http/queryClient';
import { Trans, useTranslation } from 'react-i18next';

export function PatientsList() {
  const { data, error, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } = usePatients();
  const navigate = useNavigate();
  const { isOpen, openModal, closeModal } = useModal();
  const [selectedPatient, setSelectedPatient] = useState<PatientPublic | null>(null);
  const { t } = useTranslation();

  // lista piatta
  const items = useMemo<PatientPublic[]>(
    () => ((data as InfiniteData<Pagination<PatientPublic>> | undefined)?.pages ?? [])
      .flatMap(p => p.data),
    [data]
  );

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // infinite scroll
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
      { root: null, rootMargin: '0px 0px 400px 0px', threshold: 0 }, // prefetch
    );

    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleOpenModal = (patient: PatientPublic) => {
    setSelectedPatient(patient);   // parametro che vuoi passare
    openModal();
  };

  const handleDelete = async () => {
    if (!selectedPatient?.id) return;

    try {
      await deletePatientApi(String(selectedPatient.id));
      notifyHelper.success(t('patients:delete.title'), t('patients:delete.success'));

      // chiudi modal e pulisci selezionato
      closeModal();
      setSelectedPatient(null);

      // 1) invalida cache → nuova chiamata al BE e lista aggiornata
      await queryClient.invalidateQueries({ queryKey: ['patients', 20] });

      // in alternativa (se la tua usePatients usa chiave diversa):
      // await queryClient.invalidateQueries({ queryKey: ['patients', 'list'] });
    } catch (e) {
      console.error(e);
      notifyHelper.error(t('error'), t('patients:delete.error'));
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <h1 className="mb-4 text-xl font-semibold">{t('patients:page.label')}</h1>
        <SkeletonList />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <h1 className="mb-2 text-xl font-semibold">{t('patients:page.label')}</h1>
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="font-medium text-red-700">{t('error')}</p>
          <p className="mt-1 text-sm text-red-700/80">{String(error.message ?? t('error'))}</p>
          <button
            onClick={() => refetch()}
            className="mt-3 inline-flex items-center rounded-md border px-3 py-1.5 text-sm hover:bg-red-100"
          >
            {t('retry')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageMeta title="EyesUP" description={t('patients:page.list')} />
      <PageBreadcrumb pageTitle={t('patients:page.label')} />
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        <div className="flex items-center justify-between border-b p-5 lg:p-6">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            {t('patients:page.list')}
          </h3>
          <Button variant="primary" onClick={() => navigate('/patients/create')}>
            {t('patients:page.addCta')}
          </Button>
        </div>
        <div className="space-y-6">
          {items.length === 0 ? (
            <div className="text-muted-foreground rounded-lg border p-6 text-sm">{t('patients:page.empty')}</div>
          ) : (
            <ul className="divide-y border-b bg-white">
              {items.map((p: PatientPublic) => (
                <li key={p.id} className="hover:bg-muted/40 px-4 py-3">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {p.surname} {p.name}
                      </p>
                    </div>
                    <div className={'space-x-4'}>
                      <button
                        onClick={() => navigate(`/patients/edit/${p.id}`)}
                        className="shadow-theme-xs flex w-full items-center justify-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-800 lg:inline-flex lg:w-auto dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/3 dark:hover:text-gray-200"
                      >
                        <svg
                          className="fill-current"
                          width="18"
                          height="18"
                          viewBox="0 0 18 18"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M15.0911 2.78206C14.2125 1.90338 12.7878 1.90338 11.9092 2.78206L4.57524 10.116C4.26682 10.4244 4.0547 10.8158 3.96468 11.2426L3.31231 14.3352C3.25997 14.5833 3.33653 14.841 3.51583 15.0203C3.69512 15.1996 3.95286 15.2761 4.20096 15.2238L7.29355 14.5714C7.72031 14.4814 8.11172 14.2693 8.42013 13.9609L15.7541 6.62695C16.6327 5.74827 16.6327 4.32365 15.7541 3.44497L15.0911 2.78206ZM12.9698 3.84272C13.2627 3.54982 13.7376 3.54982 14.0305 3.84272L14.6934 4.50563C14.9863 4.79852 14.9863 5.2734 14.6934 5.56629L14.044 6.21573L12.3204 4.49215L12.9698 3.84272ZM11.2597 5.55281L5.6359 11.1766C5.53309 11.2794 5.46238 11.4099 5.43238 11.5522L5.01758 13.5185L6.98394 13.1037C7.1262 13.0737 7.25666 13.003 7.35947 12.9002L12.9833 7.27639L11.2597 5.55281Z"
                            fill=""
                          />
                        </svg>
                        {t('edit')}
                      </button>
                      <button
                        onClick={() => handleOpenModal(p)}
                        className="shadow-theme-xs flex w-full items-center justify-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-800 lg:inline-flex lg:w-auto dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/3 dark:hover:text-gray-200"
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
                        {t('delete')}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
              {hasNextPage && (
                <li className="px-4 py-3">
                  <div ref={sentinelRef} />
                  {isFetchingNextPage && <RowSkeleton />}
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
      <Modal showCloseButton={false} isOpen={isOpen} onClose={closeModal} className="m-4 max-w-[500px]">
        <div className="no-scrollbar relative w-full max-w-[500px] overflow-y-auto rounded-3xl bg-white p-4 lg:p-4 dark:bg-gray-900">
          <div className="px-2 text-center">
            <h4 className="mb-2 text-xl font-semibold text-gray-800 dark:text-white/90">
              {t('patients:delete.title')}
            </h4>
            <p className="mb-6 text-sm text-gray-500 lg:mb-7 dark:text-gray-400">
              <Trans
                i18nKey="patients:delete.areYouSure"
                values={{ name: selectedPatient?.name, surname: selectedPatient?.surname }}
                components={{ b: <strong /> }}
              />
            </p>
          </div>
          <div className="mt-6 flex items-center justify-center gap-3 px-2">
            <Button size="sm" variant="outline" onClick={closeModal}>
              {t('no')}
            </Button>
            <Button size="sm" onClick={handleDelete}>
              {t('yes')}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

/* --- UI helpers --- */

function SkeletonList() {
  return (
    <ul className="divide-y rounded-lg border bg-white">
      {Array.from({ length: 6 }).map((_, i) => (
        <li key={i}>
          <RowSkeleton />
        </li>
      ))}
    </ul>
  );
}

function RowSkeleton() {
  return (
    <div className="px-4 py-3">
      <div className="bg-muted h-4 w-40 animate-pulse rounded" />
      <div className="bg-muted/70 mt-2 h-3 w-24 animate-pulse rounded" />
    </div>
  );
}
