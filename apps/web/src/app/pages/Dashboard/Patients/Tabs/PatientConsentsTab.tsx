import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useDropzone } from 'react-dropzone';
import { useState } from 'react';
import classNames from 'classnames';
import { PatientConsentResponseDto, ConsentType } from '@eyesup/contracts';
import { getPatientConsentsApi, uploadPatientConsentApi, deletePatientConsentApi } from '@fe/app/api/patients.api';
import { getStorageUrl } from '@fe/app/api/http/axios';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { SpinnerOne } from '@fe/app/components/ui/spinner/SpinnerOne';
import { Modal } from '@fe/app/components/ui/modal';
import Button from '../../../../components/ui/button/Button';
import { TrashBinIcon, PageIcon, CheckCircleIcon } from '../../../../icons';

interface Props {
  patientId: number;
}

const CONSENT_TYPES = [
  { type: ConsentType.PERSONAL_DATA, labelKey: 'patients:consents.personalData' },
  { type: ConsentType.CLINICAL_DATA, labelKey: 'patients:consents.clinicalData' },
  { type: ConsentType.RESEARCH, labelKey: 'patients:consents.research' },
];

export function PatientConsentsTab({ patientId }: Props) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [deletingConsentId, setDeletingConsentId] = useState<number | null>(null);

  const { data: consents, isLoading } = useQuery({
    queryKey: ['patient-consents', patientId],
    queryFn: () => getPatientConsentsApi(patientId.toString()),
  });

  const uploadMutation = useMutation({
    mutationFn: ({ type, file }: { type: ConsentType; file: File }) =>
      uploadPatientConsentApi(patientId.toString(), type, file),
    onSuccess: () => {
      notifyHelper.success(t('success', 'Successo'), t('patients:consents.uploadSuccess', 'Consenso caricato con successo'));
      queryClient.invalidateQueries({ queryKey: ['patient-consents', patientId] });
    },
    onError: () => {
      notifyHelper.error(t('error', 'Errore'), t('patients:consents.uploadError', 'Errore durante il caricamento'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (consentId: number) => deletePatientConsentApi(patientId.toString(), consentId.toString()),
    onSuccess: () => {
      notifyHelper.success(t('success', 'Successo'), t('patients:consents.deleteSuccess', 'Consenso rimosso con successo'));
      queryClient.invalidateQueries({ queryKey: ['patient-consents', patientId] });
      setDeletingConsentId(null);
    },
    onError: () => {
      notifyHelper.error(t('error', 'Errore'), t('patients:consents.deleteError', 'Errore durante la rimozione'));
      setDeletingConsentId(null);
    },
  });

  const handleDelete = () => {
    if (deletingConsentId) {
      deleteMutation.mutate(deletingConsentId);
    }
  };

  const getConsentFile = (type: ConsentType) => {
    return consents?.find((c) => c.type === type);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <SpinnerOne />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {CONSENT_TYPES.map(({ type, labelKey }) => {
          const consentFile = getConsentFile(type);

          return (
            <ConsentBox
              key={type}
              type={type}
              title={t(labelKey)}
              consentFile={consentFile}
              onUpload={(file) => uploadMutation.mutate({ type, file })}
              onDelete={() => setDeletingConsentId(consentFile?.id ?? null)}
              isUploading={uploadMutation.isPending && uploadMutation.variables?.type === type}
            />
          );
        })}
      </div>

      <Modal
        isOpen={!!deletingConsentId}
        onClose={() => !deleteMutation.isPending && setDeletingConsentId(null)}
        className="m-4 max-w-[500px]"
        showCloseButton={false}
      >
        <div className="p-6">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 dark:bg-red-500/10">
            <TrashBinIcon className="h-6 w-6 text-red-600 dark:text-red-400" />
          </div>
          <h3 className="mb-2 text-center text-xl font-bold text-gray-900 dark:text-white">
            {t('patients:consents.deleteConfirmTitle', 'Rimuovi Consenso')}
          </h3>
          <p className="mb-8 text-center text-sm text-gray-500 dark:text-gray-400">
            {t('patients:consents.deleteConfirmText', "Sei sicuro di voler rimuovere questo consenso? L'operazione non può essere annullata.")}
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-center"
              onClick={() => setDeletingConsentId(null)}
              disabled={deleteMutation.isPending}
            >
              {t('common:cancel', 'Annulla')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="w-full justify-center border-red-600 bg-red-600 text-white hover:border-red-700 hover:bg-red-700"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? t('common:deleting', 'Eliminazione...') : t('common:yes', 'Si')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function ConsentBox({
  title,
  consentFile,
  onUpload,
  onDelete,
  isUploading,
}: {
  type: ConsentType;
  title: string;
  consentFile?: PatientConsentResponseDto;
  onUpload: (file: File) => void;
  onDelete: () => void;
  isUploading: boolean;
}) {
  const { t } = useTranslation();

  const handleDrop = (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onUpload(acceptedFiles[0]);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleDrop,
    maxFiles: 1,
    accept: {
      'application/pdf': ['.pdf'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
    },
  });

  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-white/5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
            <PageIcon className="h-5 w-5" />
          </div>
          <h3 className="font-bold text-gray-900 dark:text-white">{title}</h3>
        </div>
        {consentFile && (
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-500/20 dark:text-green-400">
            <CheckCircleIcon className="h-4 w-4" />
          </div>
        )}
      </div>

      {isUploading ? (
        <div className="flex h-[150px] items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900/50">
          <SpinnerOne />
        </div>
      ) : consentFile ? (
        <div className="flex h-[150px] flex-col justify-between rounded-2xl border border-gray-100 bg-gray-50/50 p-4 transition-colors hover:border-brand-200 dark:border-gray-800 dark:bg-gray-800/40">
          <div>
            <div className="mb-2 line-clamp-2 text-sm font-semibold text-brand-600 dark:text-brand-400 break-all">
              {consentFile.filename}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {t('patients:consents.uploadedAt', 'Caricato il')} {new Date(consentFile.createdAt).toLocaleDateString()}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 mt-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => {
                const url = getStorageUrl(consentFile.path);
                window.open(url, '_blank', 'noreferrer');
              }}
            >
              {t('patients:consents.download', 'Visualizza')}
            </Button>
            <button
              onClick={onDelete}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 transition-colors hover:bg-red-100 dark:border-red-900/30 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40"
              title={t('patients:consents.remove', 'Rimuovi')}
            >
              <TrashBinIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div
          {...getRootProps()}
          className={classNames(
            'flex h-[150px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-4 text-center transition-colors',
            isDragActive
              ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-500/10'
              : 'border-gray-300 bg-gray-50 hover:border-brand-300 hover:bg-brand-50/30 dark:border-gray-700 dark:bg-gray-900 dark:hover:border-brand-500/50',
          )}
        >
          <input {...getInputProps()} />
          <div className="rounded-full bg-brand-100/50 p-3 text-brand-600 dark:bg-brand-500/20 dark:text-brand-400">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </div>
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            {t('patients:consents.dropzoneText', 'Trascina qui il documento o clicca per sfogliare')}
          </p>
        </div>
      )}
    </div>
  );
}
