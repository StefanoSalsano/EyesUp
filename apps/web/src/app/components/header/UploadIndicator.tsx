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
                className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-50 text-gray-500 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 transition relative"
                title="Upload Status"
            >
                {activeUploads > 0 ? (
                    <svg className="animate-spin h-5 w-5 text-brand-600 dark:text-brand-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                        <path d="M12 4v12m0-12l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                )}

                {activeUploads > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-500 text-[10px] font-bold text-white">
                        {activeUploads}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="absolute right-0 top-12 w-80 rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-800 dark:bg-gray-900 z-50 overflow-hidden text-sm">
                    <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                        <h4 className="font-semibold text-gray-800 dark:text-white">Trasferimenti ({jobList.length})</h4>
                        <button onClick={clearCompleted} className="text-xs text-brand-600 hover:text-brand-700 dark:text-brand-400">Pulisci</button>
                    </div>

                    <div className="max-h-64 overflow-y-auto p-2">
                        {jobList.map((job) => (
                            <div key={job.id} className="mb-2 rounded-lg p-3 bg-gray-50 dark:bg-gray-800/50">
                                <div className="flex justify-between items-center mb-1">
                                    <span className="font-medium text-gray-700 dark:text-gray-200 truncate pr-2">
                                        Visita #{job.visitId} ({job.files.length} file)
                                    </span>
                                    {job.status === 'success' && <span className="text-green-500">✓</span>}
                                    {job.status === 'error' && <span className="text-red-500">✕</span>}
                                    {job.status === 'uploading' && <span className="text-brand-500 text-xs font-medium">{job.progress}%</span>}
                                </div>

                                {job.status === 'uploading' && (
                                    <div className="w-full bg-gray-200 rounded-full h-1.5 dark:bg-gray-700 mt-2">
                                        <div
                                            className="bg-brand-500 h-1.5 rounded-full transition-all duration-300"
                                            style={{ width: `${job.progress}%` }}
                                        ></div>
                                    </div>
                                )}

                                {job.status === 'error' && (
                                    <p className="text-xs text-red-500 mt-1">{job.error}</p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
