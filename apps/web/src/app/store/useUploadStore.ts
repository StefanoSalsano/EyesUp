import { create } from 'zustand';
import { uploadVisitFilesApi } from '../api/visits.api';

export type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

export interface UploadJob {
    id: string; // unique ID for the set of files
    visitId: string | number;
    files: File[];
    progress: number; // 0-100
    status: UploadStatus;
    error?: string;
    createdAt: number;
}

interface UploadStore {
    jobs: Record<string, UploadJob>;
    activeUploads: number;

    startUpload: (visitId: string | number, files: File[]) => void;
    removeJob: (jobId: string) => void;
    clearCompleted: () => void;
}

export const useUploadStore = create<UploadStore>((set) => ({
    jobs: {},
    activeUploads: 0,

    startUpload: async (visitId, files) => {
        if (!files || files.length === 0) return;

        const jobId = `${visitId}-${Date.now()}`;

        set((state) => ({
            jobs: {
                ...state.jobs,
                [jobId]: {
                    id: jobId,
                    visitId,
                    files,
                    progress: 0,
                    status: 'uploading',
                    createdAt: Date.now(),
                },
            },
            activeUploads: state.activeUploads + 1,
        }));

        try {
            // In a real app with progress tracking we'd need an axios onUploadProgress interceptor,
            // but for simplicity and since fetch/basic axios doesn't support array chunking progress out of the box easily,
            // we'll simulate a fast progress bar then await the big payload.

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
                        jobs: { ...state.jobs, [jobId]: { ...job, progress: nextProgress } }
                    };
                });
            }, 300);

            await uploadVisitFilesApi(visitId, files);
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
                        error: error instanceof Error ? error.message : 'Upload failed'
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
            Object.values(state.jobs).forEach(job => {
                if (job.status === 'uploading') {
                    remaining[job.id] = job;
                }
            });
            return { jobs: remaining };
        });
    }
}));
