import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useLoaderData, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { VisitDetailsResponseDto, PatientResponseDto, ItemTreeNodeDto } from '@eyesup/contracts';
import Badge from '@fe/app/components/ui/badge/Badge';
import classNames from 'classnames';
import { VisitItemRenderer } from './components';
import { VisitEditor } from '../VisitEditor';
import { useVisitFiles } from '@fe/app/hooks/useVisitFiles';
import { getStorageUrl } from '@fe/app/api/http/axios';
import { useUploadStore } from '@fe/app/store/useUploadStore';
import { deleteVisitApi, updateVisitApi } from '@fe/app/api/visits.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { Modal } from '@fe/app/components/ui/modal';
import Button from '@fe/app/components/ui/button/Button';

export function PatientVisitDetails() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const { visit, patient } = useLoaderData() as {
    patientId: string;
    visitId: string;
    patient: PatientResponseDto;
    visit: VisitDetailsResponseDto;
  };

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingNodeId, setEditingNodeId] = useState<number | undefined>(undefined);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const values = useMemo(() => visit?.values ?? [], [visit?.values]);

  // Prepare initial values for the editor: Convert array to Record<string, value>
  // Key format matches VisitEditor expectation: `${valueDefId}_${eye}` or `${valueDefId}_${eye}_${suffix}`
  // However, VisitEditor mainly uses `${valueDefId}_${eye}` for initialization if they are simple types.
  // We need to map ClinicalValueResponseDto back to the format VisitEditor expects.
  const editorInitialValues = useMemo(() => {
    const initVals: Record<string, string | number | boolean> = {};
    values.forEach((v) => {
      // Logic from VisitEditor handleSave reversed:
      // We stored it as `${valueDefId}_${eye}` -> { value } in the array.
      // We need to restore it to the flat map.
      // Since we don't know the exact type (bool/text/num) from the DTO value which is just 'value',
      // we rely on the fact that `valBool`, `valText`, `valNum` are populated in the DTO.

      const key = `${v.valueDefId}_${v.eye || 'none'}`;

      // Set basekey appropriately based on VisitEditor assumptions:
      // VisitEditor mainly checks values[baseKey] for single values.
      // But if BOTH valBool and valText/valNum are present (e.g. checkbutton_text),
      // we must provide the specific suffix keys so getValidationErrors and EditorItemList read them properly.

      const hasMultiple = v.valBool != null && (v.valText != null || v.valNum != null);

      if (hasMultiple) {
        if (v.valBool != null) initVals[`${key}_bool`] = v.valBool;
        if (v.valText != null) initVals[`${key}_text`] = v.valText;
        if (v.valNum != null) initVals[`${key}_num`] = v.valNum;
        // Also provide baseKey text for legacy fallback if needed
        initVals[key] = v.valText ?? v.valNum ?? (v.valBool as boolean);
      } else {
        if (v.valBool != null) {
          initVals[key] = v.valBool;
        }

        if (v.valText != null) {
          initVals[key] = v.valText;
        }

        if (v.valNum != null) {
          initVals[key] = v.valNum;
        }
      }
    });
    return initVals;
  }, [values]);

  const queryClient = useQueryClient();
  const { data: visitFiles } = useVisitFiles(visit?.visit?.id);

  const jobsMap = useUploadStore((state) => state.jobs);

  const uploadJobs = useMemo(
    () => Object.values(jobsMap).filter((j) => String(j.targetId) === String(visit?.visit?.id)),
    [jobsMap, visit?.visit?.id],
  );

  useEffect(() => {
    const hasNewlySuccessful = uploadJobs.some((j) => j.status === 'success');
    if (hasNewlySuccessful) {
      queryClient.invalidateQueries({ queryKey: ['visit_files', visit?.visit?.id] });
      queryClient.invalidateQueries({ queryKey: ['visits', patient.id] });
      // Clear completed from store to prevent infinite refetching
      useUploadStore.getState().clearCompleted();
    }
  }, [uploadJobs, queryClient, visit?.visit?.id, patient.id]);

  const uploadingFiles = useMemo(() => {
    return uploadJobs.filter((j) => j.status === 'uploading').flatMap((job) => job.files);
  }, [uploadJobs]);

  const uploadingImages = useMemo(
    () => uploadingFiles.filter((f) => f.type.startsWith('image/')),
    [uploadingFiles],
  );
  const uploadingDocuments = useMemo(
    () => uploadingFiles.filter((f) => !f.type.startsWith('image/')),
    [uploadingFiles],
  );

  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  const images = useMemo(() => visitFiles?.filter((f) => f.type === 'image') || [], [visitFiles]);
  const documents = useMemo(() => visitFiles?.filter((f) => f.type === 'file') || [], [visitFiles]);

  const handleNext = useCallback(() => {
    if (selectedImageIndex === null || images.length <= 1) return;
    setSelectedImageIndex((prev) => (prev !== null && prev < images.length - 1 ? prev + 1 : 0));
  }, [selectedImageIndex, images.length]);

  const handlePrev = useCallback(() => {
    if (selectedImageIndex === null || images.length <= 1) return;
    setSelectedImageIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : images.length - 1));
  }, [selectedImageIndex, images.length]);

  // Keyboard navigation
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

  // Touch handlers for swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX.current - touchEndX;

    if (Math.abs(diff) > 50) {
      // Threshold for swipe
      if (diff > 0)
        handleNext(); // Swipe left
      else handlePrev(); // Swipe right
    }
    touchStartX.current = null;
  };

  if (!visit) return null;

  const { visit: visitInfo, template } = visit;
  const visitDate = new Date(visitInfo.date);

  const isDraft = visitInfo.status === 'draft';
  const canEdit = isDraft || visitInfo.status === 'closed';

  const handleEditNode = (node: ItemTreeNodeDto) => {
    if (!canEdit) return;
    setEditingNodeId(node.id);
    setIsEditorOpen(true);
  };

  const handleEditorClose = () => {
    setIsEditorOpen(false);
    setEditingNodeId(undefined);
  };

  const handleOpenEditorForFiles = () => {
    if (!canEdit) return;
    setEditingNodeId(-1);
    setIsEditorOpen(true);
  };

  const handleEditorSuccess = () => {
    // Invalidate both the visit data and files so the loader re-fetches fresh data
    queryClient.invalidateQueries({ queryKey: ['visit_files', visit?.visit?.id] });
    queryClient.invalidateQueries({ queryKey: ['visit', String(visitInfo.id)] });
    queryClient.invalidateQueries({ queryKey: ['visits', patient.id] });
    navigate('.', { replace: true });
  };

  const handleDeleteVisit = async () => {
    setIsDeleting(true);
    try {
      await deleteVisitApi(visitInfo.id);
      notifyHelper.success(
        t('success', 'Successo'),
        t('patients:visit.deleteSuccess', 'Visita eliminata con successo'),
      );
      queryClient.invalidateQueries({ queryKey: ['visits', patient.id] });
      navigate(`/patients/${patient.id}`, { replace: true });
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
    setIsClosing(true);
    try {
      await updateVisitApi(String(visitInfo.id), { status: 'closed' });
      notifyHelper.success(
        t('success', 'Successo'),
        t('patients:visit.closeSuccess', 'Visita chiusa con successo'),
      );
      queryClient.invalidateQueries({ queryKey: ['visit', String(visitInfo.id)] });
      queryClient.invalidateQueries({ queryKey: ['visits', patient.id] });
      setIsCloseModalOpen(false);
      navigate('.', { replace: true });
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      {/* Header Area */}
      <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-6">
          <button
            onClick={() => navigate(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition-all hover:border-gray-900 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:border-white dark:hover:text-white"
            title={t('back')}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div>
            <div className="mb-1 text-xs font-bold tracking-[0.2em] text-gray-400 uppercase dark:text-gray-500">
              {patient.surname} {patient.name}
            </div>
            <h1 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white">
              {visitDate.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {visitInfo.status && (
            <Badge
              size="md"
              variant="light"
              color="info"
              className={`font-bold tracking-widest uppercase shadow-sm ${visitInfo.status === 'closed' ? 'text-red-500' : ''}`}
            >
              {t(visitInfo.status)}
            </Badge>
          )}
          {isDraft && (
            <button
              onClick={() => setIsCloseModalOpen(true)}
              className="bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-900/20 dark:text-brand-400 dark:hover:bg-brand-900/40 flex h-10 items-center justify-center rounded-xl px-4 text-sm font-bold transition-colors"
              title={t('patients:visit.close', 'Chiudi Visita')}
            >
              {t('patients:visit.close', 'Chiudi Visita')}
            </button>
          )}
          <button
            onClick={() => setIsDeleteModalOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-500 transition-colors hover:bg-red-100 hover:text-red-600 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40 dark:hover:text-red-300"
            title={t('patients:visit.delete', 'Elimina Visita')}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Metadata Section */}
      <div className="mb-10 grid grid-cols-1 gap-4 rounded-3xl border border-gray-100 bg-gray-50/50 p-6 sm:grid-cols-2 lg:grid-cols-3 dark:border-gray-800 dark:bg-white/5">
        {/* Created */}
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-gray-400 shadow-sm dark:bg-gray-800">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <div>
            <div className="text-[10px] font-bold tracking-wider text-gray-400 uppercase dark:text-gray-500">
              {t('createdAt')}
            </div>
            <div className="text-sm font-bold text-gray-900 dark:text-white">
              {new Date(visitInfo.createdAt).toLocaleDateString()} {t('at')}{' '}
              {new Date(visitInfo.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
            {visitInfo.createdBy && (
              <div className="mt-0.5 text-xs text-gray-500 capitalize dark:text-gray-400">
                {t('createdBy')}:{' '}
                <span className="font-semibold text-gray-700 dark:text-gray-300">{visitInfo.createdBy}</span>
              </div>
            )}
          </div>
        </div>

        {/* Updated */}
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-gray-400 shadow-sm dark:bg-gray-800">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          </div>
          <div>
            <div className="text-[10px] font-bold tracking-wider text-gray-400 uppercase dark:text-gray-500">
              {t('lastUpdate')}
            </div>
            <div className="text-sm font-bold text-gray-900 dark:text-white">
              {new Date(visitInfo.updatedAt).toLocaleDateString()} {t('at')}{' '}
              {new Date(visitInfo.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
            {visitInfo.updatedBy && (
              <div className="mt-0.5 text-xs text-gray-500 capitalize dark:text-gray-400">
                {t('updatedBy')}:{' '}
                <span className="font-semibold text-gray-700 dark:text-gray-300">{visitInfo.updatedBy}</span>
              </div>
            )}
          </div>
        </div>

        {/* Closed */}
        {visitInfo.status === 'closed' && visitInfo.closedBy && (
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-400 shadow-sm dark:bg-red-900/20 dark:text-red-500">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <div>
              <div className="text-[10px] font-bold tracking-wider text-red-400 uppercase dark:text-red-500">
                {t('closedBy')}
              </div>
              <div className="text-sm font-bold text-gray-900 capitalize dark:text-white">
                {visitInfo.closedBy}
              </div>
              {visitInfo.closedAt && (
                <div className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  {new Date(visitInfo.closedAt).toLocaleDateString()} {t('at')}{' '}
                  {new Date(visitInfo.closedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="animate-in fade-in slide-in-from-bottom-4 space-y-8 duration-700">
        {template.items.map((node) => (
          <VisitItemRenderer
            key={node.id}
            node={node}
            values={values}
            onEdit={canEdit ? handleEditNode : undefined}
          />
        ))}
      </div>

      {canEdit && (
        <VisitEditor
          isOpen={isEditorOpen}
          onClose={handleEditorClose}
          onSuccess={handleEditorSuccess}
          patientId={patient.id}
          visitId={String(visitInfo.id)}
          initialValues={editorInitialValues}
          template={template.items}
          initialNodeId={editingNodeId}
          status={visitInfo.status}
        />
      )}

      {/* Files and Images Section */}
      {(images.length > 0 ||
        documents.length > 0 ||
        uploadingImages.length > 0 ||
        uploadingDocuments.length > 0 ||
        canEdit) && (
        <div className="animate-in fade-in slide-in-from-bottom-5 mt-10 space-y-8 duration-700">
          {canEdit &&
            images.length === 0 &&
            documents.length === 0 &&
            uploadingImages.length === 0 &&
            uploadingDocuments.length === 0 && (
              <div
                onClick={() => handleOpenEditorForFiles()}
                className="group hover:border-brand-400 hover:bg-brand-50 dark:hover:border-brand-500 dark:hover:bg-brand-500/10 flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-gray-200 bg-gray-50 py-12 text-center transition-colors dark:border-gray-800 dark:bg-gray-800/50"
              >
                <div className="group-hover:bg-brand-100 group-hover:text-brand-600 dark:group-hover:bg-brand-900 dark:group-hover:text-brand-400 mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-gray-400 shadow-sm transition-colors dark:bg-gray-800">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">Aggiungi file</h3>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Clicca qui per aggiungere immagini o documenti
                </p>
              </div>
            )}

          {/* Images Gallery */}
          {(images.length > 0 || uploadingImages.length > 0) && (
            <div
              className={classNames(
                'rounded-3xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900',
                canEdit && 'hover:border-brand-300 cursor-pointer transition-colors',
              )}
              onClick={() => canEdit && handleOpenEditorForFiles()}
            >
              <h3 className="mb-4 text-lg font-bold text-gray-900 dark:text-white">{t('images')}</h3>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {images.map((img) => (
                  <div
                    key={img.id}
                    className="group relative aspect-square cursor-pointer overflow-hidden rounded-2xl border border-gray-100 bg-gray-50 dark:border-gray-800 dark:bg-gray-800"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedImageIndex(images.indexOf(img));
                    }}
                  >
                    <img
                      src={getStorageUrl(img.path)}
                      alt={img.filename}
                      className="h-full w-full object-cover shadow-sm transition-transform duration-300 group-hover:scale-110"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/20" />
                    <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/60 to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                      <p className="truncate text-xs text-white">{img.filename}</p>
                    </div>
                  </div>
                ))}

                {/* Uploading Images Skeleton/Ghosts */}
                {uploadingImages.map((file, idx) => (
                  <div
                    key={`uploading-img-${idx}`}
                    className="relative aspect-square overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 opacity-60 dark:border-gray-700 dark:bg-gray-800"
                  >
                    <img
                      src={URL.createObjectURL(file)}
                      alt=""
                      className="h-full w-full object-cover blur-xs grayscale"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <svg
                        className="h-8 w-8 animate-spin text-white drop-shadow-md"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Documents List */}
          {(documents.length > 0 || uploadingDocuments.length > 0) && (
            <div
              className={classNames(
                'rounded-3xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900',
                canEdit && 'hover:border-brand-300 cursor-pointer transition-colors',
              )}
              onClick={() => canEdit && handleOpenEditorForFiles()}
            >
              <h3 className="mb-4 text-lg font-bold text-gray-900 dark:text-white">{t('documents')}</h3>
              <div className="flex flex-col gap-3">
                {documents.map((doc) => (
                  <a
                    key={doc.id}
                    href={getStorageUrl(doc.path)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="group hover:border-brand-500 hover:bg-brand-50 dark:hover:border-brand-400 dark:hover:bg-brand-500/10 flex flex-col items-start gap-4 rounded-2xl border border-gray-100 p-4 transition-all md:flex-row md:items-center dark:border-gray-800"
                  >
                    <div className="group-hover:bg-brand-100 group-hover:text-brand-600 dark:group-hover:bg-brand-500/20 dark:group-hover:text-brand-400 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition-colors dark:bg-gray-800 dark:text-gray-400">
                      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="truncate font-medium text-gray-900 dark:text-white">{doc.filename}</p>
                      {doc.size && <p className="text-sm text-gray-500">{(doc.size / 1024).toFixed(1)} KB</p>}
                    </div>
                    <div className="group-hover:bg-brand-500 dark:group-hover:bg-brand-600 mt-2 flex h-10 w-full shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition-colors group-hover:text-white md:mt-0 md:h-10 md:w-10 md:rounded-full dark:bg-gray-800 dark:text-gray-400">
                      <span className="mr-2 text-sm font-bold md:hidden">{t('download')}</span>
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                        />
                      </svg>
                    </div>
                  </a>
                ))}

                {/* Uploading Documents Skeleton/Ghosts */}
                {uploadingDocuments.map((doc, idx) => (
                  <div
                    key={`uploading-doc-${idx}`}
                    className="group flex flex-col items-start gap-4 rounded-2xl border border-gray-200 bg-gray-50 p-4 opacity-70 md:flex-row md:items-center dark:border-gray-800 dark:bg-gray-800/50"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gray-200 text-gray-400 dark:bg-gray-700">
                      <svg
                        className="h-6 w-6 animate-spin"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="truncate font-medium text-gray-900 dark:text-white">{doc.name}</p>
                      <p className="text-brand-500 mt-0.5 text-xs font-bold tracking-widest uppercase">
                        Caricamento in corso...
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Image Modal Lightbox */}
      {selectedImageIndex !== null && images[selectedImageIndex] && (
        <div
          className="animate-in fade-in fixed inset-0 z-50 flex items-center justify-center bg-gray-900/95 p-4 backdrop-blur-md transition-all duration-300"
          onClick={() => setSelectedImageIndex(null)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Close Button */}
          <button
            onClick={() => setSelectedImageIndex(null)}
            className="absolute top-6 right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-all hover:scale-110 hover:bg-white/20 focus:outline-none"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Navigation Buttons (Desktop) */}
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrev();
                }}
                className="absolute left-6 z-50 hidden h-14 w-14 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-all hover:scale-110 hover:bg-white/20 focus:outline-none md:flex"
              >
                <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleNext();
                }}
                className="absolute right-6 z-50 hidden h-14 w-14 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-all hover:scale-110 hover:bg-white/20 focus:outline-none md:flex"
              >
                <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </>
          )}

          <div className="relative flex max-h-full max-w-5xl flex-col items-center gap-6">
            <div className="group relative">
              <img
                src={getStorageUrl(images[selectedImageIndex].path)}
                alt={t('preview')}
                className="max-h-[80vh] w-auto rounded-2xl object-contain shadow-2xl transition-all duration-300"
                onClick={(e) => e.stopPropagation()}
              />

              {/* Image Footer / Metadata */}
              <div className="absolute right-0 -bottom-16 left-0 flex items-center justify-between px-2 text-white/70">
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-white">{images[selectedImageIndex].filename}</span>
                  <span className="text-xs tracking-widest uppercase">
                    {selectedImageIndex + 1} / {images.length}
                  </span>
                </div>

                <a
                  href={getStorageUrl(images[selectedImageIndex].path)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-2 rounded-full bg-white/10 px-6 py-2.5 text-sm font-bold text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-white/20"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                    />
                  </svg>
                  {t('openOriginal')}
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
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
    </div>
  );
}
