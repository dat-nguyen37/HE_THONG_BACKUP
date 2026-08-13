import { ReactNode } from 'react'
import Header from './Header'
import Footer from './Footer'

interface AuthLayoutProps {
  children: ReactNode
  variant?: 'default' | 'branded'
}

export default function AuthLayout({ children, variant = 'default' }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col mesh-gradient">
      <Header variant={variant} />
      <main className="flex-grow flex items-center justify-center px-margin-mobile py-margin-desktop overflow-hidden">
        <div className="relative z-10 w-full max-w-[440px]">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  )
}
