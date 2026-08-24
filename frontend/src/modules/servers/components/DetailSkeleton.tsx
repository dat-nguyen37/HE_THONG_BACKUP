export default function DetailSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-4 bg-surface-container-highest rounded w-32" />
      <div className="bg-surface-container border border-outline-variant rounded-xl p-5">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-surface-container-highest" />
          <div className="space-y-2">
            <div className="h-5 bg-surface-container-highest rounded w-48" />
            <div className="h-4 bg-surface-container-highest rounded w-64" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="bg-surface-container border border-outline-variant rounded-xl p-5 space-y-3"
          >
            <div className="h-5 bg-surface-container-highest rounded w-1/3" />
            {[1, 2, 3].map((j) => (
              <div key={j} className="h-4 bg-surface-container-highest rounded w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
