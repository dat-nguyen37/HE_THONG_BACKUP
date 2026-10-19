import { useCallback, useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'infrahub-theme'

function readTheme(): Theme {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
}

/** Theme sáng (mặc định) / tối — lưu localStorage, áp lên html[data-theme] (index.html đọc lại khi tải trang) */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(readTheme)

  const setTheme = useCallback((next: Theme) => {
    if (next === 'dark') document.documentElement.setAttribute('data-theme', 'dark')
    else document.documentElement.removeAttribute('data-theme')
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // trình duyệt chặn storage — theme chỉ giữ trong phiên
    }
    setThemeState(next)
    window.dispatchEvent(new CustomEvent('infrahub-theme', { detail: next }))
  }, [])

  // Đồng bộ giữa nhiều nơi dùng hook trong cùng trang
  useEffect(() => {
    const onChange = () => setThemeState(readTheme())
    window.addEventListener('infrahub-theme', onChange)
    return () => window.removeEventListener('infrahub-theme', onChange)
  }, [])

  return { theme, setTheme, toggle: () => setTheme(theme === 'dark' ? 'light' : 'dark') }
}
