export default function FilesPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Stats skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-surface-container-low border border-outline-variant rounded-xl p-5">
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-surface-container-highest rounded w-1/4" />
            <div className="h-6 bg-surface-container-highest rounded w-1/3" />
            <div className="h-2 bg-surface-container-highest rounded w-full" />
          </div>
        </div>
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
          <div className="animate-pulse space-y-3 flex flex-col items-center">
            <div className="w-10 h-10 bg-surface-container-highest rounded" />
            <div className="h-4 bg-surface-container-highest rounded w-1/2" />
            <div className="h-6 bg-surface-container-highest rounded w-1/3" />
          </div>
        </div>
      </div>

      {/* Tabs skeleton */}
      <div className="h-10 bg-surface-container-highest rounded-lg w-48" />

      {/* Tree skeleton */}
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-surface-container-low border border-outline-variant rounded-xl p-4">
            <div className="animate-pulse flex items-center gap-3">
              <div className="w-10 h-10 bg-surface-container-highest rounded-lg" />
              <div className="space-y-2 flex-1">
                <div className="h-4 bg-surface-container-highest rounded w-1/4" />
                <div className="h-3 bg-surface-container-highest rounded w-1/3" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
