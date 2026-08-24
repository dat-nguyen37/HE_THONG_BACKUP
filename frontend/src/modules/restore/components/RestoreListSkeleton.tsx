export default function RestoreListSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="h-14 bg-surface-container-low border border-outline-variant rounded-lg animate-pulse"
        />
      ))}
    </div>
  );
}
