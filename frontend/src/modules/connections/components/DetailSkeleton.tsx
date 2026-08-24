export default function DetailSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      {/* Header skeleton */}
      <div className="flex justify-between items-center">
        <div className="h-4 bg-surface-container-highest rounded w-32" />
        <div className="flex gap-3">
          <div className="h-10 bg-surface-container-highest rounded-lg w-36" />
          <div className="h-10 bg-surface-container-highest rounded-lg w-24" />
        </div>
      </div>

      {/* Card skeleton */}
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6">
        <div className="flex justify-between items-start mb-6">
          <div className="space-y-2">
            <div className="h-6 bg-surface-container-highest rounded w-48" />
            <div className="h-4 bg-surface-container-highest rounded w-24" />
          </div>
          <div className="h-7 bg-surface-container-highest rounded-full w-28" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 bg-surface-container-highest rounded w-12" />
              <div className="h-4 bg-surface-container-highest rounded w-20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
