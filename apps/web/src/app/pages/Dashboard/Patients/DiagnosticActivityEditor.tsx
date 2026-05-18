import { z } from 'zod';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Modal } from '@fe/app/components/ui/modal';
import Button from '@fe/app/components/ui/button/Button';
import Alert from '@fe/app/components/ui/alert/Alert';
import Label from '@fe/app/components/form/Label';
import DatePicker from '@fe/app/components/form/date-picker';
import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import {
  useCreateDiagnosticActivity,
  useUpdateDiagnosticActivity,
  useDiagnosticActivityFiles,
  useDeleteDiagnosticActivityFile,
} from '@fe/app/hooks/useDiagnosticActivities';
import { useDiagnosticTypes } from '@fe/app/hooks/useDiagnosticTypes';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { EyeSide, DiagnosticActivityResponseDto } from '@eyesup/contracts';
import Select from '@fe/app/components/form/Select';
import Input from '@fe/app/components/form/input/InputField';
import TextArea from '@fe/app/components/form/input/TextArea';
import { useDropzone } from 'react-dropzone';
import { useUploadStore } from '@fe/app/store/useUploadStore';
import { getStorageUrl } from '@fe/app/api/http/axios';
import classNames from 'classnames';

const diagnosticActivitySchema = z.object({
  date: z.date({ message: '' }),
  eye: z.nativeEnum(EyeSide, { message: '' }),
  typeId: z.number().nullable().optional(),
  operator: z.string().optional().or(z.literal('')),
  report: z.string().optional().or(z.literal('')),
});

export type DiagnosticActivityFormData = z.infer<typeof diagnosticActivitySchema>;

export interface DiagnosticActivityEditorProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: number;
  activityId?: string;
  initialData?: Partial<DiagnosticActivityFormData> & {
    typeDeleted?: boolean;
    diagnosticTypeName?: string;
  };
  onSuccess?: (activity: DiagnosticActivityResponseDto) => void;
}

export function DiagnosticActivityEditor({
  isOpen,
  onClose,
  patientId,
  activityId,
  initialData,
  onSuccess,
}: DiagnosticActivityEditorProps) {
  const { t } = useTranslation();
  const createActivity = useCreateDiagnosticActivity();
  const updateActivity = useUpdateDiagnosticActivity();

  const { data: diagnosticTypesData, isLoading: isLoadingTypes } = useDiagnosticTypes();
  const allTypes = useMemo(
    () => diagnosticTypesData?.pages.flatMap((p) => p.data) || [],
    [diagnosticTypesData],
  );

  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const startUpload = useUploadStore((state) => state.startUpload);
  const { data: rawExistingFiles = [] } = useDiagnosticActivityFiles(activityId);
  const existingFiles = useMemo(
    () => [...rawExistingFiles].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [rawExistingFiles],
  );
  const deleteFile = useDeleteDiagnosticActivityFile();
  const [deletingFileIds, setDeletingFileIds] = useState<Set<number>>(new Set());
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const images = useMemo(() => {
    const existing = existingFiles
      .filter((f) => f.type === 'image' || f.mimetype?.startsWith('image/'))
      .map((f) => ({ url: getStorageUrl(f.path), name: f.filename, isNew: false }));
    const pending = pendingFiles
      .filter((f) => f.type.startsWith('image/'))
      .map((f) => ({ url: URL.createObjectURL(f), name: f.name, isNew: true }));
    return [...existing, ...pending];
  }, [existingFiles, pendingFiles]);

  const handleNext = useCallback(() => {
    if (selectedImageIndex === null || images.length <= 1) return;
    setSelectedImageIndex((prev) => (prev !== null && prev < images.length - 1 ? prev + 1 : 0));
  }, [selectedImageIndex, images.length]);

  const handlePrev = useCallback(() => {
    if (selectedImageIndex === null || images.length <= 1) return;
    setSelectedImageIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : images.length - 1));
  }, [selectedImageIndex, images.length]);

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

  const handleTouchStart = (e: React.TouchEvent) => { touchStartX.current = e.touches[0].clientX; };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) { diff > 0 ? handleNext() : handlePrev(); }
    touchStartX.current = null;
  };

  const onDrop = (acceptedFiles: File[]) => {
    setPendingFiles((prev) => [...prev, ...acceptedFiles]);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (input) input.value = '';
  };

  const removePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const removeExistingFile = async (fileId: number) => {
    if (!activityId) return;
    try {
      setDeletingFileIds((prev) => new Set(prev).add(fileId));
      await deleteFile.mutateAsync({ activityId, fileId });
    } finally {
      setDeletingFileIds((prev) => { const next = new Set(prev); next.delete(fileId); return next; });
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, noClick: true, noKeyboard: true });

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    register,
    formState: { errors, isSubmitting },
  } = useForm<DiagnosticActivityFormData>({
    resolver: zodResolver(diagnosticActivitySchema),
    defaultValues: initialData || { date: new Date() },
  });

  useEffect(() => {
    if (isOpen) {
      setPendingFiles([]);
      setDeletingFileIds(new Set());
      setSelectedImageIndex(null);
      setSubmitError(null);

      const defaults: DiagnosticActivityFormData = {
        date: new Date(),
        eye: undefined as unknown as EyeSide,
        typeId: undefined,
        operator: '',
        report: '',
      };
      const dataToReset = initialData ? { ...defaults, ...initialData } : defaults;
      if (initialData?.typeDeleted) dataToReset.typeId = null;
      reset(dataToReset as DiagnosticActivityFormData);
    }
  }, [isOpen, initialData, reset]);

  const selectedTypeId = watch('typeId');

  const typeOptions = useMemo(() => {
    const options = allTypes.map((type) => ({ label: type.name, value: type.id.toString() }));
    const mappedId = selectedTypeId === null && initialData?.typeDeleted ? 'deleted_type' : selectedTypeId?.toString();
    const isInOptions = options.some((o) => o.value === mappedId);
    if (!isInOptions && initialData?.diagnosticTypeName) {
      options.push({
        label: initialData.typeDeleted
          ? `${initialData.diagnosticTypeName} (${t('common:removed', 'Rimosso')})`
          : initialData.diagnosticTypeName,
        value: initialData.typeDeleted ? 'deleted_type' : (selectedTypeId?.toString() ?? ''),
      });
    }
    return options;
  }, [allTypes, selectedTypeId, initialData, t]);

  const onSubmit = async (data: DiagnosticActivityFormData) => {
    try {
      const payload = {
        ...data,
        patientId,
        date: data.date.toISOString(),
        typeId: data.typeId ?? null,
      };

      let result;
      let savedActivityId = activityId;

      if (activityId) {
        result = await updateActivity.mutateAsync({ id: activityId, data: payload });
        notifyHelper.success(t('common:success', 'Successo'), t('patients:diagnosticActivities.edit.success', 'Attività diagnostica aggiornata'));
      } else {
        result = await createActivity.mutateAsync(payload);
        savedActivityId = result.id.toString();
        notifyHelper.success(t('common:success', 'Successo'), t('patients:diagnosticActivities.add.success', 'Attività diagnostica creata'));
      }

      if (pendingFiles.length > 0 && savedActivityId) {
        startUpload(savedActivityId, pendingFiles, 'diagnostic_activity');
      }

      onSuccess?.(result as DiagnosticActivityResponseDto);
      onClose();
    } catch (error: unknown) {
      const errorMessage =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        t('common:genericError', 'Si è verificato un errore imprevisto.');
      setSubmitError(errorMessage);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} showCloseButton={false} className="max-w-3xl overflow-hidden p-0">
      <div {...getRootProps()} className="flex h-full w-full flex-col outline-none">
        <input {...getInputProps()} />

        {isDragActive && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-brand-500/20 backdrop-blur-sm">
            <div className="rounded-2xl bg-white px-8 py-6 text-center shadow-2xl dark:bg-gray-800">
              <svg className="mx-auto mb-4 h-12 w-12 text-brand-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m-8-8h16" />
              </svg>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">{t('common:dropFilesHere', 'Rilascia qui i file')}</h3>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[90vh] flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between border-b bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              {activityId
                ? t('patients:diagnosticActivities.edit.title', 'Modifica Attività Diagnostica')
                : t('patients:diagnosticActivities.add.title', 'Nuova Attività Diagnostica')}
            </h3>
            <button type="button" onClick={onClose} className="text-gray-400 transition-colors hover:text-gray-500 dark:hover:text-gray-300">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto bg-gray-50/50 p-6 dark:bg-black/10">
            <div className="flex flex-col gap-8">
              {initialData?.typeDeleted && (
                <Alert
                  variant="warning"
                  title={t('common:warning', 'Attenzione')}
                  message={t('patients:diagnosticActivities.deletedTypeWarning', 'Il tipo di attività diagnostica associato è stato eliminato. Selezionane uno nuovo.')}
                />
              )}

              {/* Sezione 1: Informazioni Operative */}
              <section className="space-y-4">
                <h4 className="text-[11px] font-bold tracking-widest text-gray-400 uppercase">
                  {t('patients:diagnosticActivities.sections.info', 'Informazioni Attività')}
                </h4>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>
                      {t('forms:diagnosticActivities.date.label', 'Data')} <span className="text-error-500">*</span>
                    </Label>
                    <DatePicker
                      id="diagnostic-activity-date"
                      placeholder="dd/mm/yyyy"
                      error={!!errors.date}
                      hint={errors.date?.message}
                      defaultDate={watch('date')}
                      onChange={(dates) => { if (dates[0]) setValue('date', dates[0]); }}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>
                      {t('forms:diagnosticActivities.type.label', 'Tipo')}
                    </Label>
                    {isLoadingTypes ? (
                      <div className="h-10 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
                    ) : (
                      <Select
                        options={typeOptions}
                        placeholder={t('forms:diagnosticActivities.type.placeholder', 'Seleziona tipo')}
                        allowEmpty={true}
                        error={!!errors.typeId}
                        hint={errors.typeId?.message}
                        defaultValue={selectedTypeId === null && initialData?.typeDeleted ? 'deleted_type' : selectedTypeId?.toString()}
                        onChange={(val) =>
                          setValue('typeId', val === 'deleted_type' ? null : (val ? parseInt(val, 10) : undefined))
                        }
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>
                      {t('forms:diagnosticActivities.eye.label', 'Occhio')} <span className="text-error-500">*</span>
                    </Label>
                    <Select
                      options={[
                        { label: t('common:rightEye', 'Destro'), value: EyeSide.RIGHT },
                        { label: t('common:leftEye', 'Sinistro'), value: EyeSide.LEFT },
                        { label: t('common:bothEyes', 'Entrambi'), value: EyeSide.BOTH },
                      ]}
                      placeholder={t('forms:diagnosticActivities.eye.placeholder', 'Seleziona occhio')}
                      allowEmpty={true}
                      error={!!errors.eye}
                      hint={errors.eye?.message}
                      defaultValue={watch('eye')}
                      onChange={(val) => setValue('eye', val as EyeSide)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>{t('forms:diagnosticActivities.operator.label', 'Operatore')}</Label>
                    <Input
                      placeholder={t('forms:diagnosticActivities.operator.placeholder', 'Nome operatore')}
                      error={!!errors.operator}
                      hint={errors.operator?.message}
                      {...register('operator')}
                    />
                  </div>
                </div>
              </section>

              {/* Sezione 2: Referto */}
              <section className="space-y-4">
                <h4 className="text-[11px] font-bold tracking-widest text-gray-400 uppercase">
                  {t('patients:diagnosticActivities.sections.report', 'Referto')}
                </h4>
                <div className="space-y-2">
                  <Label>{t('forms:diagnosticActivities.report.label', 'Referto / Diagnosi')}</Label>
                  <Controller
                    name="report"
                    control={control}
                    render={({ field }) => (
                      <TextArea
                        rows={4}
                        className="resize-none"
                        placeholder={t('forms:diagnosticActivities.report.placeholder', 'Referto o note diagnostiche')}
                        value={field.value}
                        onChange={field.onChange}
                      />
                    )}
                  />
                </div>
              </section>

              {/* Sezione 3: Allegati */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-bold tracking-widest text-gray-400 uppercase">
                    {t('common:attachments', 'Allegati')}
                  </h4>
                  <div className="bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold">
                    {pendingFiles.length + existingFiles.length}
                  </div>
                </div>

                <div className="flex flex-wrap gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
                      if (input) input.click();
                    }}
                    className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 text-gray-500 transition-all hover:border-brand-300 hover:bg-brand-50/30 hover:text-brand-600 dark:border-gray-800 dark:bg-white/5 dark:hover:border-brand-800/50 dark:hover:bg-brand-500/5 dark:hover:text-brand-400"
                  >
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-sm dark:bg-gray-800">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                        <path d="M12 4v16m-8-8h16" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <span className="text-[10px] font-bold">{t('common:add', 'Aggiungi')}</span>
                  </button>

                  {existingFiles.map((file) => {
                    const isImage = file.type === 'image' || file.mimetype?.startsWith('image/');
                    const isDeleting = deletingFileIds.has(Number(file.id));
                    const url = getStorageUrl(file.path);
                    const imgIndex = isImage ? images.findIndex((img) => img.url === url) : -1;
                    return (
                      <div
                        key={`existing-${file.id}`}
                        className={classNames(
                          'group relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition-all dark:border-gray-800 dark:bg-gray-900',
                          isDeleting ? 'opacity-50' : 'cursor-pointer hover:ring-2 hover:ring-brand-500',
                        )}
                        onClick={() => isImage && !isDeleting && setSelectedImageIndex(imgIndex)}
                      >
                        {isImage ? (
                          <img src={url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex flex-col items-center gap-1 text-gray-400">
                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            <span className="max-w-[70px] truncate text-[8px] font-medium px-1">{file.filename}</span>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); removeExistingFile(Number(file.id)); }}
                          disabled={isDeleting}
                          className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-gray-400 shadow-sm transition-all hover:text-red-500 group-hover:opacity-100 sm:opacity-0 dark:bg-gray-800/90"
                        >
                          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    );
                  })}

                  {pendingFiles.map((file, idx) => {
                    const isImage = file.type.startsWith('image/');
                    const url = URL.createObjectURL(file);
                    const imgIndex = isImage ? images.findIndex((img) => img.url === url) : -1;
                    return (
                      <div
                        key={`pending-${idx}`}
                        className="group relative flex h-24 w-24 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-brand-100 bg-brand-50/10 shadow-sm transition-all hover:ring-2 hover:ring-brand-500 dark:border-brand-900/30 dark:bg-brand-500/5"
                        onClick={() => isImage && setSelectedImageIndex(imgIndex)}
                      >
                        {isImage ? (
                          <img src={url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex flex-col items-center gap-1 text-brand-400">
                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            <span className="max-w-[70px] truncate text-[8px] font-medium px-1">{file.name}</span>
                          </div>
                        )}
                        <div className="absolute top-1 left-1 rounded-full bg-brand-500 px-1 py-0.5 text-[6px] font-bold text-white uppercase">New</div>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); removePendingFile(idx); }}
                          className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-gray-400 shadow-sm transition-all hover:text-red-500 group-hover:opacity-100 sm:opacity-0 dark:bg-gray-800/90"
                        >
                          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-col gap-4 border-t bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
            {submitError && <Alert variant="error" title={t('common:error', 'Errore')} message={submitError} />}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={onClose} type="button">{t('common:actions.cancel', 'Annulla')}</Button>
              <Button variant="primary" type="submit" disabled={isSubmitting}>
                {activityId ? t('common:actions.save', 'Salva') : t('common:actions.create', 'Crea')}
              </Button>
            </div>
          </div>
        </form>
      </div>

      {/* Lightbox */}
      {selectedImageIndex !== null && images[selectedImageIndex] && (
        <div
          className="animate-in fade-in fixed inset-0 z-99999 flex items-center justify-center bg-gray-900/95 p-4 backdrop-blur-md"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <button
            onClick={() => setSelectedImageIndex(null)}
            className="absolute top-6 right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-all hover:scale-110 hover:bg-white/20"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          {images.length > 1 && (
            <>
              <button onClick={handlePrev} className="absolute left-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-all hover:scale-110 hover:bg-white/20">
                <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" /></svg>
              </button>
              <button onClick={handleNext} className="absolute right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-all hover:scale-110 hover:bg-white/20">
                <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
              </button>
            </>
          )}
          <div className="relative flex max-h-full max-w-5xl flex-col items-center gap-6">
            <img
              src={images[selectedImageIndex].url}
              alt="Full size"
              className="max-h-[80vh] w-auto rounded-2xl object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </Modal>
  );
}
