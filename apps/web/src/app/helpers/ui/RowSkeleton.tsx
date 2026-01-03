export function RowSkeleton() {
  return (
    <div className="px-4 py-3">
      <div className="bg-muted h-4 w-40 animate-pulse rounded" />
      <div className="bg-muted/70 mt-2 h-3 w-24 animate-pulse rounded" />
    </div>
  );
}
