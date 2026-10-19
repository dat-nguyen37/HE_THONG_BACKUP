import { useAuth } from '../../contexts/AuthContext'

/**
 * Viewer chỉ đọc (backend chặn bằng requireWriteAccess) → ẩn nút thêm/sửa/xoá/chạy.
 * Chỉ để giao diện gọn; quyền thật vẫn do backend quyết định.
 */
export function useCanWrite(): boolean {
  const { user } = useAuth()
  return user?.role === 'admin'
}
