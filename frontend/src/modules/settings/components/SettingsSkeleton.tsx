export default function SettingsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 bg-surface-container-highest rounded w-48" />
      <div className="h-10 bg-surface-container-highest rounded-lg w-96" />
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 space-y-4">
        <div className="h-5 bg-surface-container-highest rounded w-1/3" />
        <div className="grid grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-4 bg-surface-container-highest rounded w-1/4" />
              <div className="h-10 bg-surface-container-highest rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
