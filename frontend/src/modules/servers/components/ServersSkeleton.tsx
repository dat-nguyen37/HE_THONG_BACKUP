export default function ServersSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="bg-surface-container border border-outline-variant rounded-xl p-5 animate-pulse"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-surface-container-highest" />
            <div className="space-y-2 flex-1">
              <div className="h-4 bg-surface-container-highest rounded w-1/2" />
              <div className="h-3 bg-surface-container-highest rounded w-1/3" />
            </div>
          </div>
          <div className="h-3 bg-surface-container-highest rounded w-2/3 mb-3" />
          <div className="h-3 bg-surface-container-highest rounded w-1/2" />
        </div>
      ))}
    </div>
  );
}
