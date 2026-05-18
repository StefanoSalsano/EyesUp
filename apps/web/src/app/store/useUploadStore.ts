import { create } from 'zustand';
import { uploadVisitFilesApi } from '../api/visits.api';
import { uploadTreatmentFilesApi } from '../api/treatments.api';
import { uploadDiagnosticActivityFilesApi } from '../api/diagnostic-activities.api';

export type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';
export type UploadMode = 'visit' | 'treatment' | 'diagnostic_activity';

export interface UploadJob {
  id: string; // unique ID for the set of files
  targetId: string | number; // visitId or treatmentId
  files: File[];
  progress: number; // 0-100
  status: UploadStatus;
  mode: UploadMode;
  error?: string;
  createdAt: number;
}

interface UploadStore {
  jobs: Record<string, UploadJob>;
  activeUploads: number;

  startUpload: (targetId: string | number, files: File[], mode?: UploadMode) => void;
  removeJob: (jobId: string) => void;
  clearCompleted: () => void;
}

export const useUploadStore = create<UploadStore>((set) => ({
  jobs: {},
  activeUploads: 0,

  startUpload: async (targetId, files, mode = 'visit') => {
    if (!files || files.length === 0) return;

    const jobId = `${mode}-${targetId}-${Date.now()}`;

    set((state) => ({
      jobs: {
        ...state.jobs,
        [jobId]: {
          id: jobId,
          targetId,
          files,
          progress: 0,
          status: 'uploading',
          mode,
          createdAt: Date.now(),
        },
      },
      activeUploads: state.activeUploads + 1,
    }));

    try {
      const progressInterval = setInterval(() => {
        set((state) => {
          const job = state.jobs[jobId];
          if (!job || job.status !== 'uploading') {
            clearInterval(progressInterval);
            return state;
          }
          // Fake progress up to 90%
          const nextProgress = Math.min(job.progress + Math.floor(Math.random() * 15), 90);
          return {
            jobs: { ...state.jobs, [jobId]: { ...job, progress: nextProgress } },
          };
        });
      }, 300);

      if (mode === 'visit') {
        await uploadVisitFilesApi(targetId, files);
      } else if (mode === 'treatment') {
        await uploadTreatmentFilesApi(targetId, files);
      } else {
        await uploadDiagnosticActivityFilesApi(targetId, files);
      }
      
      clearInterval(progressInterval);

      set((state) => ({
        jobs: {
          ...state.jobs,
          [jobId]: { ...state.jobs[jobId], progress: 100, status: 'success' },
        },
        activeUploads: state.activeUploads - 1,
      }));
    } catch (error) {
      set((state) => ({
        jobs: {
          ...state.jobs,
          [jobId]: {
            ...state.jobs[jobId],
            progress: 0,
            status: 'error',
            error: error instanceof Error ? error.message : 'Upload failed',
          },
        },
        activeUploads: state.activeUploads - 1,
      }));
    }
  },

  removeJob: (jobId) => {
    set((state) => {
      const { [jobId]: removed, ...rest } = state.jobs;
      return { jobs: rest };
    });
  },

  clearCompleted: () => {
    set((state) => {
      const remaining: Record<string, UploadJob> = {};
      Object.values(state.jobs).forEach((job) => {
        if (job.status === 'uploading') {
          remaining[job.id] = job;
        }
      });
      return { jobs: remaining };
    });
  },
}));
