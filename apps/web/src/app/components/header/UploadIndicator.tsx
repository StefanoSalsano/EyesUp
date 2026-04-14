import { useUploadStore } from '../../store/useUploadStore';
import { useState } from 'react';

export const UploadIndicator = () => {
  const { activeUploads, jobs, clearCompleted } = useUploadStore();
  const [isOpen, setIsOpen] = useState(false);

  const jobList = Object.values(jobs).sort((a, b) => b.createdAt - a.createdAt);

  if (jobList.length === 0) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gray-50 text-gray-500 transition hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
        title="Upload Status"
      >
        {activeUploads > 0 ? (
          <svg
            className="text-brand-600 dark:text-brand-400 h-5 w-5 animate-spin"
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
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 4v12m0-12l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}

        {activeUploads > 0 && (
          <span className="bg-brand-500 absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold text-white">
            {activeUploads}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute top-12 right-0 z-50 w-80 overflow-hidden rounded-xl border border-gray-200 bg-white text-sm shadow-lg dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-gray-800">
            <h4 className="font-semibold text-gray-800 dark:text-white">Trasferimenti ({jobList.length})</h4>
            <button
              onClick={clearCompleted}
              className="text-brand-600 hover:text-brand-700 dark:text-brand-400 text-xs"
            >
              Pulisci
            </button>
          </div>

          <div className="max-h-64 overflow-y-auto p-2">
            {jobList.map((job) => (
              <div key={job.id} className="mb-2 rounded-lg bg-gray-50 p-3 dark:bg-gray-800/50">
                <div className="mb-1 flex items-center justify-between">
                  <span className="truncate pr-2 font-medium text-gray-700 dark:text-gray-200">
                    {job.mode === 'visit' ? 'Visita' : 'Trattamento'} #{job.targetId} ({job.files.length} file)
                  </span>
                  {job.status === 'success' && <span className="text-green-500">✓</span>}
                  {job.status === 'error' && <span className="text-red-500">✕</span>}
                  {job.status === 'uploading' && (
                    <span className="text-brand-500 text-xs font-medium">{job.progress}%</span>
                  )}
                </div>

                {job.status === 'uploading' && (
                  <div className="mt-2 h-1.5 w-full rounded-full bg-gray-200 dark:bg-gray-700">
                    <div
                      className="bg-brand-500 h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${job.progress}%` }}
                    ></div>
                  </div>
                )}

                {job.status === 'error' && <p className="mt-1 text-xs text-red-500">{job.error}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
