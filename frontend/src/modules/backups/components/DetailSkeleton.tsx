export default function DetailSkeleton() {
  return (
    <div className="max-w-3xl animate-pulse space-y-6">
      <div className="h-4 bg-surface-container-highest rounded w-32" />
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-lg bg-surface-container-highest" />
          <div className="space-y-2 flex-1">
            <div className="h-5 bg-surface-container-highest rounded w-1/3" />
            <div className="h-4 bg-surface-container-highest rounded w-1/4" />
          </div>
        </div>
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
