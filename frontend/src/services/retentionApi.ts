/**
 * Retention API Service
 */

import { request } from './api'

export interface RetentionConfig {
  id: string
  connectionId: string
  connectionName?: string
  connectionType?: string
  name: string
  retentionDays: number
  fileTypes: string[]
  isActive: boolean
  lastRunAt: string | null
  lastDeletedCount: number
  createdAt: string
  updatedAt: string
}

export interface PaginatedRetentions {
  items: RetentionConfig[]
  total: number
  page: number
  totalPages: number
}

export const retentionApi = {
  getAll: async (page = 1, limit = 10) => {
    const res = await request<{ success: boolean; data: PaginatedRetentions }>(`/retention?page=${page}&limit=${limit}`, { method: 'GET' })
    return res.data
  },

  getById: async (id: string) => {
    const res = await request<{ success: boolean; data: RetentionConfig }>(`/retention/${id}`, { method: 'GET' })
    return res.data
  },

  create: async (data: { connectionId: string; name: string; retentionDays: number; fileTypes?: string[] }) => {
    const res = await request<{ success: boolean; data: RetentionConfig }>('/retention', { method: 'POST', body: data })
    return res.data
  },

  update: async (id: string, data: { name?: string; retentionDays?: number; fileTypes?: string[] }) => {
    const res = await request<{ success: boolean; data: RetentionConfig }>(`/retention/${id}`, { method: 'PUT', body: data })
    return res.data
  },

  toggle: async (id: string) => {
    const res = await request<{ success: boolean; data: RetentionConfig }>(`/retention/${id}/toggle`, { method: 'PATCH' })
    return res.data
  },

  delete: async (id: string) => {
    const res = await request<{ success: boolean; data: { message: string } }>(`/retention/${id}`, { method: 'DELETE' })
    return res.data
  },

  execute: async () => {
    const res = await request<{ success: boolean; data: { configName: string; connectionName: string; deletedCount: number }[] }>('/retention/execute', { method: 'POST' })
    return res.data
  },
}
