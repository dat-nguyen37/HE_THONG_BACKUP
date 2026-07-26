export default function Footer() {
  return (
    <footer className="bg-surface border-t border-outline-variant w-full bottom-0 z-50">
      <div className="flex flex-col md:flex-row justify-between items-center py-8 px-margin-desktop max-w-max-width mx-auto gap-4">
        <div className="font-label-md text-label-md font-semibold text-on-surface">
          WebBackupManager
        </div>
        <div className="flex flex-wrap justify-center gap-6">
          <a className="text-on-surface-variant font-label-sm hover:text-primary transition-colors" href="#">
            Privacy Policy
          </a>
          <a className="text-on-surface-variant font-label-sm hover:text-primary transition-colors" href="#">
            Terms of Service
          </a>
          <a className="text-on-surface-variant font-label-sm hover:text-primary transition-colors" href="#">
            Security Documentation
          </a>
        </div>
        <div className="font-label-sm text-on-surface-variant">
          &copy; 2024 WebBackupManager. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
