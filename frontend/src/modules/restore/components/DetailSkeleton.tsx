export default function DetailSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-4 bg-surface-container-highest rounded w-32" />
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-6 bg-surface-container-highest rounded w-48" />
          <div className="h-4 bg-surface-container-highest rounded w-64" />
        </div>
      </div>
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 space-y-4">
        <div className="h-6 bg-surface-container-highest rounded w-16" />
        <div className="h-2 bg-surface-container-highest rounded w-full" />
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-surface-container-highest rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}
