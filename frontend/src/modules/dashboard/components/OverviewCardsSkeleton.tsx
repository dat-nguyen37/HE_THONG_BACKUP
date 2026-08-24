export default function OverviewCardsSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-surface-container-highest rounded w-1/2" />
            <div className="h-8 bg-surface-container-highest rounded w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
