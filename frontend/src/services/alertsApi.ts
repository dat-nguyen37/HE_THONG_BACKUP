/**
 * Alerts API Service
 */

import { request } from './api'

export interface Alert {
  id: string
  type: string
  severity: string
  title: string
  message: string
  connectionId: string | null
  backupId: string | null
  restoreId: string | null
  isRead: boolean
  isDismissed: boolean
  createdAt: string
}

export interface PaginatedAlerts {
  alerts: Alert[]
  total: number
  page: number
  totalPages: number
}

/** Thống kê trên cảnh báo chưa ẩn */
export interface AlertStats {
  total: number
  unread: number
  error: number
  warning: number
  info: number
  last7Days: number
}

export const alertsApi = {
  getAll: async (params?: { unreadOnly?: boolean; page?: number; limit?: number; severity?: string }) => {
    const query = new URLSearchParams()
    if (params?.unreadOnly) query.set('unread', 'true')
    if (params?.page) query.set('page', params.page.toString())
    if (params?.limit) query.set('limit', params.limit.toString())
    if (params?.severity) query.set('severity', params.severity)
    const queryString = query.toString()
    const res = await request<{ success: boolean; data: PaginatedAlerts }>(`/alerts${queryString ? `?${queryString}` : ''}`, { method: 'GET' })
    return res.data
  },

  getStats: async () => {
    const res = await request<{ success: boolean; data: AlertStats }>('/alerts/stats', { method: 'GET' })
    return res.data
  },

  getUnreadCount: async () => {
    const res = await request<{ success: boolean; data: { count: number } }>('/alerts/unread-count', { method: 'GET' })
    return res.data.count
  },

  markAsRead: async (id: string) => {
    const res = await request<{ success: boolean; message: string }>(`/alerts/${id}/read`, { method: 'PATCH' })
    return res
  },

  markAllAsRead: async () => {
    const res = await request<{ success: boolean; message: string }>('/alerts/read-all', { method: 'PATCH' })
    return res
  },

  dismiss: async (id: string) => {
    const res = await request<{ success: boolean; message: string }>(`/alerts/${id}/dismiss`, { method: 'PATCH' })
    return res
  },
}
