export default function DetailSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-4 bg-surface-container-highest rounded w-32" />
      <div className="flex items-start gap-4">
        <div className="w-14 h-14 bg-surface-container-highest rounded-xl" />
        <div className="space-y-2 flex-1">
          <div className="h-6 bg-surface-container-highest rounded w-1/3" />
          <div className="h-4 bg-surface-container-highest rounded w-1/2" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="bg-surface-container-low border border-outline-variant rounded-xl p-5 space-y-4"
          >
            <div className="h-5 bg-surface-container-highest rounded w-1/3" />
            <div className="grid grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((j) => (
                <div key={j} className="space-y-2">
                  <div className="h-3 bg-surface-container-highest rounded w-1/2" />
                  <div className="h-4 bg-surface-container-highest rounded w-3/4" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
