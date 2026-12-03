export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function CardSkeletons({ count = 6, image = true }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card space-y-4 p-5">
          {image && <Skeleton className="h-40 !rounded-[1.125rem]" />}
          <div className="flex justify-between gap-4"><Skeleton className="h-6 w-1/2" /><Skeleton className="h-6 w-20 !rounded-full" /></div>
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-11 !rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function RowSkeletons({ count = 5, className = 'h-12' }) {
  return (
    <div className="space-y-3 p-5" role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => <Skeleton key={i} className={className} />)}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-32 sm:px-6" role="status" aria-label="Loading page">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="mt-4 h-14 w-2/3 max-w-xl" />
      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-36 !rounded-[1.75rem]" />)}
      </div>
      <Skeleton className="mt-6 h-80 !rounded-[1.75rem]" />
    </div>
  );
}
