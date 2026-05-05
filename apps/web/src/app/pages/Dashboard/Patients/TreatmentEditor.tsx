import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Modal } from '@fe/app/components/ui/modal';
import Button from '@fe/app/components/ui/button/Button';
import Alert from '@fe/app/components/ui/alert/Alert';
import Label from '@fe/app/components/form/Label';
import DatePicker from '@fe/app/components/form/date-picker';
import { useEffect, useMemo } from 'react';
import { useCreateTreatment, useUpdateTreatment } from '@fe/app/hooks/useTreatments';
import { useDrugs } from '@fe/app/hooks/useDrugs';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { TFunction } from 'i18next';
import { EyeSide } from '@eyesup/contracts';
import { useTreatmentTypes } from '@fe/app/hooks/useTreatmentTypes';
import Select from '@fe/app/components/form/Select';
import Input from '@fe/app/components/form/input/InputField';
import Checkbox from '@fe/app/components/form/input/Checkbox';
import TextArea from '@fe/app/components/form/input/TextArea';
import { Controller } from 'react-hook-form';
import { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useUploadStore } from '@fe/app/store/useUploadStore';
import { useTreatmentFiles, useDeleteTreatmentFile } from '@fe/app/hooks/useTreatments';
import { getStorageUrl } from '@fe/app/api/http/axios';
import classNames from 'classnames';
import { useCallback, useRef } from 'react';
import { useQueryClient, InfiniteData } from '@tanstack/react-query';
import { Pagination, TreatmentResponseDto } from '@eyesup/contracts';

const ALLOW_MULTIPLE_TREATMENTS_PER_DAY = import.meta.env.VITE_ALLOW_MULTIPLE_TREATMENTS === 'true';

export const getTreatmentSchema = (t: TFunction, treatmentTypes: { id: number; hasDrug: boolean }[]) =>
  z.object({
    date: z.date({
      message: t('validation:required', 'Campo obbligatorio'),
    }),
    eye: z.nativeEnum(EyeSide, {
      message: t('validation:required', 'Campo obbligatorio'),
    }),
    typeId: z
      .number({
        message: t('validation:required', 'Campo obbligatorio'),
      })
      .nullable()
      .refine((val) => val !== null && val !== undefined, {
        message: t('validation:required', 'Campo obbligatorio'),
      }),
    surgeon: z.string().min(1, { message: t('validation:required', 'Campo obbligatorio') }),
    drugId: z.string().nullable().optional(),
    untreated: z.boolean(),
    missing: z.boolean(),
    lot: z.string().optional().or(z.literal('')),
    expirationDate: z.date().optional().nullable(),
    complications: z.string().optional().or(z.literal('')),
    notes: z.string().optional().or(z.literal('')),
  }).superRefine((data, ctx) => {
    if (data.typeId !== null && data.typeId !== undefined) {
      const selectedType = treatmentTypes.find((type) => type.id === data.typeId);
      if (selectedType?.hasDrug && !data.untreated && !data.missing) {
        if (!data.drugId || data.drugId === 'deleted_drug') {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: t('validation:required', 'Campo obbligatorio'),
            path: ['drugId'],
          });
        }
        if (!data.lot) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: t('validation:required', 'Campo obbligatorio'),
            path: ['lot'],
          });
        }
        if (!data.expirationDate) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: t('validation:required', 'Campo obbligatorio'),
            path: ['expirationDate'],
          });
        }
      }
    }
  });

export type TreatmentFormData = z.infer<ReturnType<typeof getTreatmentSchema>>;

export interface TreatmentEditorProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: number;
  treatmentId?: string;
  initialData?: Partial<TreatmentFormData> & {
    treatmentTypeName?: string;
    typeDeleted?: boolean;
    drugName?: string;
    drugDeleted?: boolean;
  };
  onSuccess?: (treatment: TreatmentResponseDto) => void;
}

export function TreatmentEditor({
  isOpen,
  onClose,
  patientId,
  treatmentId,
  initialData,
  onSuccess,
}: TreatmentEditorProps) {
  const { t } = useTranslation();
  const createTreatment = useCreateTreatment();
  const updateTreatment = useUpdateTreatment();
  const { data: drugsData } = useDrugs();
  const allDrugs = useMemo(() => drugsData?.pages.flatMap((page) => page.data) || [], [drugsData]);

  // Caricamento dinamico dei tipi di trattamento
  const { data: treatmentTypesData, isLoading: isLoadingTypes } = useTreatmentTypes();
  const allTreatmentTypes = useMemo(() => treatmentTypesData?.pages.flatMap((p) => p.data) || [], [treatmentTypesData]);

  const treatmentSchema = useMemo(() => getTreatmentSchema(t, allTreatmentTypes), [t, allTreatmentTypes]);
  const queryClient = useQueryClient();

  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const startUpload = useUploadStore((state) => state.startUpload);
  const { data: rawExistingFiles = [] } = useTreatmentFiles(treatmentId);
  const existingFiles = useMemo(() => {
    return [...rawExistingFiles].sort((a, b) => {
      const timeDiff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return timeDiff !== 0 ? timeDiff : a.id - b.id;
    });
  }, [rawExistingFiles]);
  const deleteFile = useDeleteTreatmentFile();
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
      if (diff > 0) handleNext();
      else handlePrev();
    }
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
    if (!treatmentId) return;
    try {
      setDeletingFileIds((prev) => new Set(prev).add(fileId));
      await deleteFile.mutateAsync({ treatmentId, fileId });
    } catch (error) {
      console.error('Failed to delete file', error);
    } finally {
      setDeletingFileIds((prev) => {
        const next = new Set(prev);
        next.delete(fileId);
        return next;
      });
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    noClick: true,
    noKeyboard: true,
  });

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    register,
    formState: { errors, isSubmitting },
  } = useForm<TreatmentFormData>({
    resolver: zodResolver(treatmentSchema),
    defaultValues: initialData || {
      date: new Date(),
    },
  });

  useEffect(() => {
    if (isOpen) {
      setPendingFiles([]);
      setDeletingFileIds(new Set());
      setSelectedImageIndex(null);
      setSubmitError(null);

      const defaultValues: TreatmentFormData = {
        date: new Date(),
        eye: undefined as unknown as EyeSide,
        typeId: undefined as unknown as number,
        drugId: '',
        surgeon: '',
        untreated: false,
        missing: false,
        lot: '',
        expirationDate: null,
        complications: '',
        notes: '',
      };

      const dataToReset = initialData ? { ...defaultValues, ...initialData } : defaultValues;

      // Se il tipo di trattamento è stato eliminato, forziamo il valore a null
      // in modo che il campo risulti "vuoto" e la validazione Zod (che ora è .nullable() + .refine())
      // blocchi il salvataggio finché non viene selezionato un nuovo tipo valido.
      if (initialData?.typeDeleted) {
        dataToReset.typeId = null;
      }

      // Stessa logica per il farmaco
      if (initialData?.drugDeleted) {
        dataToReset.drugId = 'deleted_drug';
      }

      reset(dataToReset as TreatmentFormData);
    }
  }, [isOpen, initialData, reset]);

  const selectedTypeId = watch('typeId');
  const selectedDrugId = watch('drugId');
  const isUntreated = watch('untreated');
  const isMissing = watch('missing');

  // Trova il tipo selezionato e controlla hasDrug
  const selectedTreatmentType = allTreatmentTypes.find((t) => t.id === selectedTypeId);
  const selectedTypeHasDrug = useMemo(() => {
    if (selectedTreatmentType) return selectedTreatmentType.hasDrug;
    // Se il tipo è eliminato e avevamo un farmaco (o un farmaco eliminato), mostriamo comunque la sezione
    return !!(initialData?.typeDeleted && (initialData.drugId || initialData.drugDeleted));

  }, [selectedTreatmentType, initialData]);

  const treatmentTypeOptions = useMemo(() => {
    const options = allTreatmentTypes.map((type) => ({
      label: type.name,
      value: type.id.toString(),
    }));

    const currentTypeId = selectedTypeId;
    const mappedCurrentId = currentTypeId === null && initialData?.typeDeleted ? 'deleted_type' : currentTypeId?.toString();
    const isCurrentInOptions = options.some(o => o.value === mappedCurrentId);

    if (!isCurrentInOptions && initialData?.treatmentTypeName) {
      if (initialData.typeDeleted) {
        options.push({
          label: `${initialData.treatmentTypeName} (${t('common:removed', 'Rimosso')})`,
          value: 'deleted_type',
        });
      } else if (currentTypeId) {
        options.push({
          label: initialData.treatmentTypeName,
          value: currentTypeId.toString(),
        });
      }
    }

    return options;
  }, [allTreatmentTypes, selectedTypeId, initialData, t]);

  const drugOptions = useMemo(() => {
    const options = allDrugs.map((drug) => ({
      label: drug.name,
      value: drug.id.toString(),
    }));

    const currentDrugId = selectedDrugId;
    const mappedCurrentId = currentDrugId === null && initialData?.drugDeleted ? 'deleted_drug' : currentDrugId?.toString();
    const isCurrentInOptions = options.some(o => o.value === mappedCurrentId);

    if (!isCurrentInOptions && initialData?.drugName) {
      if (initialData.drugDeleted) {
        options.push({
          label: `${initialData.drugName} (${t('common:removed', 'Rimosso')})`,
          value: 'deleted_drug',
        });
      } else if (currentDrugId) {
        options.push({
          label: initialData.drugName,
          value: currentDrugId.toString(),
        });
      }
    }

    return options;
  }, [allDrugs, selectedDrugId, initialData, t]);

  useEffect(() => {
    if (selectedTypeId && !selectedTypeHasDrug) {
      setValue('drugId', '');
      setValue('lot', '');
      setValue('expirationDate', null);
    }
  }, [selectedTypeId, selectedTypeHasDrug, setValue]);

  // Mutual exclusivity logic and clearing related fields
  useEffect(() => {
    if (isUntreated) {
      setValue('missing', false);
      setValue('lot', '');
      setValue('expirationDate', null);
    }
  }, [isUntreated, setValue]);

  useEffect(() => {
    if (isMissing) {
      setValue('untreated', false);
      setValue('lot', '');
      setValue('expirationDate', null);
    }
  }, [isMissing, setValue]);

  const isTrackingDisabled = !selectedTypeHasDrug || isUntreated || isMissing;
  const isDrugRequired = selectedTypeHasDrug && !isUntreated && !isMissing;

  const onSubmit = async (data: TreatmentFormData) => {
    try {
      if (!ALLOW_MULTIPLE_TREATMENTS_PER_DAY && data.date && data.eye) {
        const queries = queryClient.getQueriesData<InfiniteData<Pagination<TreatmentResponseDto>>>({
          queryKey: ['treatments', patientId],
        });

        let hasTreatmentConflict = false;
        const targetDateStr = data.date.toISOString().split('T')[0];

        for (const [, treatmentsData] of queries) {
          if (treatmentsData && treatmentsData.pages) {
            const found = treatmentsData.pages.some((page) =>
              page.data.some((tr) =>
                (tr.date || tr.createdAt).startsWith(targetDateStr) &&
                tr.eye === data.eye &&
                (!treatmentId || tr.id.toString() !== treatmentId)
              )
            );
            if (found) {
              hasTreatmentConflict = true;
              break;
            }
          }
        }

        if (hasTreatmentConflict) {
          setSubmitError(t('treatments:duplicateError'));
          return;
        }
      }

      const payload = {
        ...data,
        patientId,
        date: data.date.toISOString(),
        typeId: data.typeId,
        drugId: selectedTypeHasDrug && data.drugId ? (parseInt(data.drugId, 10)) : null,
        expirationDate: data.expirationDate ? data.expirationDate.toISOString() : null,
      };

      let result;
      let savedTreatmentId = treatmentId;
      if (treatmentId) {
        result = await updateTreatment.mutateAsync({ id: treatmentId, data: payload });
        notifyHelper.success(
          t('common:success', 'Successo'),
          t('treatments:edit.success'),
        );
      } else {
        result = await createTreatment.mutateAsync(payload);
        savedTreatmentId = result.id.toString();
        notifyHelper.success(
          t('common:success', 'Successo'),
          t('treatments:add.success'),
        );
      }

      if (pendingFiles.length > 0 && savedTreatmentId) {
        startUpload(savedTreatmentId, pendingFiles, 'treatment');
      }

      onSuccess?.(result as TreatmentResponseDto);
      onClose();
    } catch (error: unknown) {
      console.error('Failed to save treatment', error);
      const errorMessage = (error as { response?: { data?: { message?: string } } })?.response?.data?.message || t('common:genericError', 'Si è verificato un errore imprevisto.');
      setSubmitError(errorMessage);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton={false}
      className="max-w-3xl overflow-hidden p-0"
    >
      <div {...getRootProps()} className="flex h-full w-full flex-col outline-none">
        <input {...getInputProps()} />

        {/* Drag Overlay */}
        {isDragActive && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-brand-500/20 backdrop-blur-sm">
            <div className="rounded-2xl bg-white px-8 py-6 text-center shadow-2xl dark:bg-gray-800">
              <svg
                className="mx-auto mb-4 h-12 w-12 text-brand-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m-8-8h16"
                />
              </svg>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {t('common:dropFilesHere', 'Rilascia qui i file')}
              </h3>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[90vh] flex-col overflow-hidden">
        {/* Fixed Header */}
        <div className="flex items-center justify-between border-b bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">
            {treatmentId
              ? t('patients:page.editTreatment', 'Modifica Trattamento')
              : t('patients:page.recordTreatment', 'Registra Trattamento')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 transition-colors hover:text-gray-500 dark:hover:text-gray-300"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto bg-gray-50/50 p-6 dark:bg-black/10">
          <div className="flex flex-col gap-8">
            {(initialData?.typeDeleted || initialData?.drugDeleted) && (
              <Alert
                variant="warning"
                title={t('common:warning', 'Attenzione')}
                message={t('treatments:deletedElementsWarning')}
              />
            )}
            {/* Sezione 1: Informazioni Operative */}
            <section className="space-y-4">
              <h4 className="text-[11px] font-bold tracking-widest text-gray-400 uppercase">
                {t('treatments:sections.operative', 'Informazioni Operative')}
              </h4>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>
                    {t('forms:treatments.date.label', 'Data')} <span className="text-error-500">*</span>
                  </Label>
                  <DatePicker
                    id="treatment-date"
                    placeholder="dd/mm/yyyy"
                    error={!!errors.date}
                    hint={errors.date?.message}
                    defaultDate={watch('date')}
                    onChange={(dates) => {
                      if (dates[0]) setValue('date', dates[0]);
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <Label>
                    {t('forms:treatments.type.label', 'Tipo')} <span className="text-error-500">*</span>
                  </Label>
                  {isLoadingTypes ? (
                    <div className="h-10 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
                  ) : (
                    <Select
                      options={treatmentTypeOptions}
                      placeholder={t('forms:treatments.type.placeholder', 'Seleziona tipo')}
                      allowEmpty={true}
                      error={!!errors.typeId}
                      hint={errors.typeId?.message}
                      defaultValue={watch('typeId') === null && initialData?.typeDeleted ? 'deleted_type' : watch('typeId')?.toString()}
                      onChange={(val) => setValue('typeId', val === 'deleted_type' ? null : (val ? parseInt(val, 10) : (undefined as unknown as number)))}
                    />
                  )}
                </div>

                <div className="space-y-2">
                  <Label>
                    {t('forms:treatments.eye.label', 'Occhio')} <span className="text-error-500">*</span>
                  </Label>
                  <Select
                    options={[
                      {
                        label: t('common:rightEye', 'Destro'),
                        value: EyeSide.RIGHT,
                      },
                      {
                        label: t('common:leftEye', 'Sinistro'),
                        value: EyeSide.LEFT,
                      },
                    ]}
                    placeholder={t('forms:treatments.eye.placeholder', 'Seleziona occhio')}
                    allowEmpty={true}
                    error={!!errors.eye}
                    hint={errors.eye?.message}
                    defaultValue={watch('eye')}
                    onChange={(val) => setValue('eye', val as EyeSide)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>
                    {t('forms:treatments.surgeon.label', 'Chirurgo')}{' '}
                    <span className="text-error-500">*</span>
                  </Label>
                  <Input
                    placeholder={t('forms:treatments.surgeon.placeholder', 'Nome del chirurgo')}
                    error={!!errors.surgeon}
                    hint={errors.surgeon?.message}
                    {...register('surgeon')}
                  />
                </div>
              </div>
            </section>

            {/* Sezione 2: Box Trattamento con Farmaco (Condizionale) */}
            {selectedTypeHasDrug && (
              <section className="relative overflow-hidden rounded-2xl border border-brand-100 bg-brand-50/20 p-5 dark:border-brand-900/30 dark:bg-brand-500/5">
                <div className="mb-5 flex items-center justify-between">
                  <h4 className="text-[11px] font-bold tracking-widest text-brand-600 uppercase dark:text-brand-400">
                    {t('treatments:sections.ivt', 'Dettagli Farmaco e Tracciabilità')}
                  </h4>
                  <div className="flex gap-4">
                    <Checkbox
                      id="untreated"
                      label={t('forms:treatments.untreated.badge', 'Non trattato')}
                      {...register('untreated')}
                      className="text-xs"
                    />
                    <Checkbox
                      id="missing"
                      label={t('forms:treatments.missing.badge', 'Missing')}
                      {...register('missing')}
                      className="text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5">
                      {t('forms:treatments.drug.label', 'Farmaco')}{' '}
                      {isDrugRequired && <span className="text-error-500">*</span>}
                    </Label>
                    <Select
                      options={drugOptions}
                      placeholder={t('forms:treatments.drug.placeholder', 'Seleziona farmaco')}
                      allowEmpty={true}
                      error={!!errors.drugId}
                      hint={errors.drugId?.message}
                      defaultValue={watch('drugId') === null && initialData?.drugDeleted ? 'deleted_drug' : (watch('drugId') || '')}
                      onChange={(val) => setValue('drugId', val === 'deleted_drug' ? null : (val || null))}
                    />
                  </div>

                  <div
                    className={`grid grid-cols-1 gap-6 transition-opacity duration-300 sm:grid-cols-2 ${
                      isTrackingDisabled ? 'opacity-50 pointer-events-none' : ''
                    }`}
                  >
                    <div className="space-y-2">
                      <Label className="flex items-center gap-1.5">
                        {t('forms:treatments.lot.label', 'Lotto')}{' '}
                        {isDrugRequired && <span className="text-error-500">*</span>}
                      </Label>
                      <Input
                        placeholder={t('forms:treatments.lot.placeholder', 'Lotto')}
                        error={!!errors.lot}
                        hint={errors.lot?.message}
                        {...register('lot')}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="flex items-center gap-1.5">
                        {t('forms:treatments.expirationDate.label', 'Scadenza')}{' '}
                        {isDrugRequired && <span className="text-error-500">*</span>}
                      </Label>
                      <Controller
                        name="expirationDate"
                        control={control}
                        render={({ field }) => (
                          <DatePicker
                            id="treatment-expiration-date"
                            defaultDate={field.value || undefined}
                            onChange={(dates) => field.onChange(dates[0] || null)}
                            placeholder="dd/mm/yyyy"
                            error={!!errors.expirationDate}
                            hint={errors.expirationDate?.message}
                          />
                        )}
                      />
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Sezione 3: Note e Complicanze */}
            <section className="space-y-6">
              <h4 className="text-[11px] font-bold tracking-widest text-gray-400 uppercase">
                {t('treatments:sections.notes', 'Note e Complicanze')}
              </h4>
              <div className="grid grid-cols-1 gap-6">
                <div className="space-y-2">
                  <Label>{t('forms:treatments.complications.label', 'Complicanze')}</Label>
                  <Controller
                    name="complications"
                    control={control}
                    render={({ field }) => (
                      <TextArea
                        rows={2}
                        className="resize-none"
                        placeholder={t(
                          'forms:treatments.complications.placeholder',
                          'Eventuali complicanze',
                        )}
                        value={field.value}
                        onChange={field.onChange}
                      />
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <Label>{t('forms:treatments.notes.label', 'Note')}</Label>
                  <Controller
                    name="notes"
                    control={control}
                    render={({ field }) => (
                      <TextArea
                        rows={2}
                        className="resize-none"
                        placeholder={t('forms:treatments.notes.placeholder', 'Note sul trattamento')}
                        value={field.value}
                        onChange={field.onChange}
                      />
                    )}
                  />
                </div>
              </div>
            </section>

            {/* Sezione 4: Allegati */}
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
                {/* Upload Button */}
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
                      <path
                        d="M12 4v16m-8-8h16"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <span className="text-[10px] font-bold">{t('common:add', 'Aggiungi')}</span>
                </button>

                {/* Existing Files */}
                {existingFiles.map((file) => {
                  const isImage = file.type === 'image' || file.mimetype?.startsWith('image/');
                  const isDeleting = deletingFileIds.has(Number(file.id));
                  const url = getStorageUrl(file.path);

                  // Find index in combined images array
                  const imgIndex = isImage ? images.findIndex(img => img.url === url) : -1;

                  return (
                    <div
                      key={`existing-${file.id}`}
                      className={classNames(
                        'group relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition-all dark:border-gray-800 dark:bg-gray-900',
                        isDeleting ? 'opacity-50' : 'cursor-pointer hover:ring-2 hover:ring-brand-500'
                      )}
                      onClick={() => isImage && !isDeleting && setSelectedImageIndex(imgIndex)}
                    >
                      {isImage ? (
                        <img
                          src={url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-gray-400">
                          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                              d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span className="max-w-[70px] truncate text-[8px] font-medium px-1">
                            {file.filename}
                          </span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeExistingFile(Number(file.id));
                        }}
                        disabled={isDeleting}
                        className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-gray-400 shadow-sm transition-all hover:text-red-500 group-hover:opacity-100 sm:opacity-0 dark:bg-gray-800/90"
                      >
                        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </div>
                  );
                })}

                {/* Pending Files */}
                {pendingFiles.map((file, idx) => {
                  const isImage = file.type.startsWith('image/');
                  const url = URL.createObjectURL(file);

                  // Find index in combined images array
                  const imgIndex = isImage ? images.findIndex(img => img.url === url) : -1;

                  return (
                    <div
                      key={`pending-${idx}`}
                      className="group relative flex h-24 w-24 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-brand-100 bg-brand-50/10 shadow-sm transition-all hover:ring-2 hover:ring-brand-500 dark:border-brand-900/30 dark:bg-brand-500/5"
                      onClick={() => isImage && setSelectedImageIndex(imgIndex)}
                    >
                      {isImage ? (
                        <img
                          src={url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-brand-400">
                          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                              d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span className="max-w-[70px] truncate text-[8px] font-medium px-1">
                            {file.name}
                          </span>
                        </div>
                      )}

                      <div className="absolute top-1 left-1 rounded-full bg-brand-500 px-1 py-0.5 text-[6px] font-bold text-white uppercase">
                        New
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removePendingFile(idx);
                        }}
                        className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-gray-400 shadow-sm transition-all hover:text-red-500 group-hover:opacity-100 sm:opacity-0 dark:bg-gray-800/90"
                      >
                        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="flex flex-col gap-4 border-t bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
          {submitError && (
            <Alert variant="error" title={t('common:error', 'Errore')} message={submitError} />
          )}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onClose} type="button">
              {t('common:actions.cancel', 'Annulla')}
            </Button>
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {treatmentId ? t('common:actions.save', 'Salva') : t('common:actions.create', 'Crea')}
            </Button>
          </div>
        </div>
      </form>
    </div>

    {/* Lightbox Modal */}
    {selectedImageIndex !== null && images[selectedImageIndex] && (
      <div
        className="animate-in fade-in fixed inset-0 z-99999 flex items-center justify-center bg-gray-900/95 p-4 backdrop-blur-md transition-all duration-300"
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

        {/* Navigation Buttons */}
        {images.length > 1 && (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              className="absolute left-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-all hover:scale-110 hover:bg-white/20 focus:outline-none md:flex"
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
              className="absolute right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-all hover:scale-110 hover:bg-white/20 focus:outline-none md:flex"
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
              src={images[selectedImageIndex].url}
              alt="Full size attachment"
              className="max-h-[80vh] w-auto rounded-2xl object-contain shadow-2xl transition-all duration-300"
              onClick={(e) => e.stopPropagation()}
            />

            {/* Image Footer / Metadata */}
            <div className="absolute right-0 -bottom-16 left-0 flex items-center justify-between px-2 text-white/70">
              <div className="flex flex-col text-left">
                <span className="text-sm font-bold text-white">
                  {images[selectedImageIndex].name}
                  {images[selectedImageIndex].isNew && (
                    <span className="ml-2 rounded-full bg-brand-500 px-1.5 py-0.5 text-[8px] tracking-widest text-white uppercase">
                      New
                    </span>
                  )}
                </span>
                <span className="text-xs tracking-widest uppercase">
                  {selectedImageIndex + 1} / {images.length}
                </span>
              </div>

              <a
                href={images[selectedImageIndex].url}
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
                {t('common:actions.openOriginal', 'Apri originale')}
              </a>
            </div>
          </div>
        </div>
      </div>
    )}
  </Modal>
);
}
