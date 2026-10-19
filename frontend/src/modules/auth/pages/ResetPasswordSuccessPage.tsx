import { Link } from 'react-router-dom'
import AuthLayout from '../../../shared/components/AuthLayout'
import Icon from '../../../shared/components/Icon'
import { buttonClass } from '../../../shared/components/Button'

/** Sau khi gửi yêu cầu quên mật khẩu — không tiết lộ email có tồn tại hay không */
export default function ResetPasswordSuccessPage() {
  return (
    <AuthLayout>
      <div className="flex flex-col items-center text-center gap-3">
        <span className="h-12 w-12 rounded-full bg-success/15 text-success flex items-center justify-center">
          <Icon name="mark_email_read" size={26} />
        </span>
        <h1 className="text-headline-md text-on-surface">Kiểm tra email</h1>
        <p className="text-body-md text-on-surface-variant">
          Nếu email có trong hệ thống, link đặt lại mật khẩu đã được gửi. Link có hiệu lực 60 phút.
        </p>
        <p className="text-body-sm text-outline">Không thấy email? Kiểm tra thư rác, hoặc nhờ quản trị viên kiểm tra cấu hình SMTP.</p>
      </div>
      <Link to="/login" className={buttonClass('primary', 'lg', 'w-full')}>
        Về trang đăng nhập
      </Link>
    </AuthLayout>
  )
}
