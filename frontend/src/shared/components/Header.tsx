interface HeaderProps {
  variant?: 'default' | 'branded'
}

export default function Header({ variant = 'default' }: HeaderProps) {
  if (variant === 'branded') {
    return (
      <header className="w-full border-b border-outline-variant bg-surface/80 backdrop-blur-md z-50">
        <div className="flex items-center h-16 px-margin-desktop max-w-max-width mx-auto">
          <div className="flex items-center gap-2 font-headline-md text-headline-md font-bold text-primary">
            <span
              className="material-symbols-outlined"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              shield_with_heart
            </span>
            WebBackupManager
          </div>
        </div>
      </header>
    )
  }

  return (
    <header className="bg-surface border-b border-outline-variant w-full top-0 left-0 z-50">
      <div className="flex items-center h-16 px-margin-desktop max-w-max-width mx-auto">
        <div className="flex items-center gap-2 font-headline-md text-headline-md font-bold text-primary">
          <span className="material-symbols-outlined">shield_with_heart</span>
          WebBackupManager
        </div>
      </div>
    </header>
  )
}
