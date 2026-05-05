import { useUploadStore } from '../../store/useUploadStore';

export const UploadIndicator = () => {
  const jobs = useUploadStore((state) => state.jobs);
  const activeUploads = useUploadStore((state) => state.activeUploads);

  // Consideriamo solo i job in stato 'uploading'
  const activeJobs = Object.values(jobs).filter((j) => j.status === 'uploading');

  if (activeJobs.length === 0) return null;

  // Calcoliamo la media del progresso
  const totalProgress = activeJobs.reduce((sum, job) => sum + job.progress, 0);
  const avgProgress = totalProgress / activeJobs.length;

  // SVG math
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (avgProgress / 100) * circumference;

  return (
    <div
      className="relative flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-600 shadow-sm dark:bg-brand-500/10 dark:text-brand-400"
      title={`Caricamento in corso... ${Math.round(avgProgress)}%`}
    >
      <svg className="absolute inset-0 h-10 w-10 -rotate-90 transform" viewBox="0 0 40 40">
        {/* Background track circle */}
        <circle
          cx="20"
          cy="20"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          className="opacity-20"
        />
        {/* Progress circle */}
        <circle
          cx="20"
          cy="20"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-300 ease-out"
        />
      </svg>

      {/* Testo al centro (numero di file attivi) */}
      <span className="text-[12px] font-black leading-none">{activeUploads}</span>
    </div>
  );
};
