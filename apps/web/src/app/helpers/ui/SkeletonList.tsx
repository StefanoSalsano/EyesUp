import { RowSkeleton } from './RowSkeleton';

export function SkeletonList() {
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
