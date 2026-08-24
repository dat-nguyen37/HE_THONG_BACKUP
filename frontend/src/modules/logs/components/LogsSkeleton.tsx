export default function LogsSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="bg-surface-container-low border border-outline-variant rounded-xl p-4 animate-pulse"
        >
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-surface-container-highest" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-surface-container-highest rounded w-1/3" />
              <div className="h-3 bg-surface-container-highest rounded w-2/3" />
              <div className="h-3 bg-surface-container-highest rounded w-1/4" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
