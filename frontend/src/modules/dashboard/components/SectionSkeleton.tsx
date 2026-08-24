export default function SectionSkeleton() {
  return (
    <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
      <div className="animate-pulse space-y-4">
        <div className="h-4 bg-surface-container-highest rounded w-1/3" />
        <div className="space-y-2">
          <div className="h-3 bg-surface-container-highest rounded w-full" />
          <div className="h-3 bg-surface-container-highest rounded w-2/3" />
        </div>
      </div>
    </div>
  );
}
