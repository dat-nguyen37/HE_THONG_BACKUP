import { useAuth } from '../../contexts/AuthContext'

/**
 * Viewer chỉ đọc (backend chặn bằng requireWriteAccess) → ẩn nút thêm/sửa/xoá/chạy.
 * Admin hệ thống và user thuộc công ty đều có quyền thao tác trong phạm vi được phép.
 * Chỉ để giao diện gọn; quyền thật vẫn do backend quyết định.
 */
export function useCanWrite(): boolean {
  const { user } = useAuth()
  return user?.role === 'admin' || user?.role === 'user'
}

/** Chỉ admin toàn hệ thống mới quản lý danh mục công ty, tài khoản và xem toàn bộ công ty */
export function useIsAdmin(): boolean {
  const { user } = useAuth()
  return user?.role === 'admin'
}
