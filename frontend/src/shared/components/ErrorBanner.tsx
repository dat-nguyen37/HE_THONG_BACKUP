interface ErrorBannerProps {
  message: string
  onRetry?: () => void
}

export default function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <div className="bg-error/10 border border-error/20 rounded-xl p-4">
      <div className="flex items-start gap-3">
        <span className="material-symbols-outlined text-error mt-0.5">error</span>
        <div className="flex-1">
          <p className="text-on-surface text-sm">{message}</p>
        </div>
        {onRetry && (
          <button
            onClick={onRetry}
            className="text-primary text-sm font-medium hover:underline"
          >
            Retry
          </button>
        )}
      </div>
    </div>
  )
}
