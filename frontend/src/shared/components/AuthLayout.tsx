import { ReactNode } from 'react'
import Icon from './Icon'

interface AuthLayoutProps {
  children: ReactNode
  /** Tiêu đề trong thẻ */
  title?: ReactNode
  description?: ReactNode
}

/** Khung trang đăng nhập / quên mật khẩu — ngoại lệ duy nhất được trang trí nhẹ (DESIGN.md §1) */
export default function AuthLayout({ children, title, description }: AuthLayoutProps) {
  return (
    <div className="min-h-screen mesh-gradient flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[400px] flex flex-col gap-6 animate-fade-up">
        <div className="flex items-center justify-center gap-2.5">
          <span className="brand-mark h-10 w-10 rounded-lg flex items-center justify-center shadow-md shadow-primary-container/30">
            <Icon name="shield" size={20} filled />
          </span>
          <span className="text-headline-md text-on-surface">InfraHub</span>
        </div>
        <div className="glass-panel rounded-xl p-6 sm:p-8 shadow-pop flex flex-col gap-6 animate-scale-in">
          {(title || description) && (
            <div className="flex flex-col gap-1.5">
              {title && <h1 className="text-headline-md text-on-surface">{title}</h1>}
              {description && <p className="text-body-md text-on-surface-variant">{description}</p>}
            </div>
          )}
          {children}
        </div>
        <p className="text-center text-body-sm text-outline">Sao lưu · khôi phục · đồng bộ dữ liệu nội bộ</p>
      </div>
    </div>
  )
}
