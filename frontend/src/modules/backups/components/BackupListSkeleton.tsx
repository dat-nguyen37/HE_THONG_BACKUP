export default function BackupListSkeleton() {
  return (
    <div className="space-y-6 px-2 sm:px-4 lg:px-6">
      {/* Tabs skeleton */}
      <div className="h-10 bg-surface-container-highest rounded-lg w-48" />

      {/* Content skeleton */}
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-5 bg-surface-container-highest rounded w-1/3" />
            <div className="h-10 bg-surface-container-highest rounded w-full" />
            <div className="h-24 bg-surface-container-highest rounded w-full" />
          </div>
        </div>
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-5 bg-surface-container-highest rounded w-1/2" />
            <div className="h-16 bg-surface-container-highest rounded w-full" />
          </div>
        </div>
      </div>

      {/* Table skeleton */}
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6">
        <div className="animate-pulse space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 bg-surface-container-highest rounded" />
          ))}
        </div>
      </div>
    </div>
  );
}
