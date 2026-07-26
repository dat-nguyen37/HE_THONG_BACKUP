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

export const FILE_TYPE_OPTIONS = [
  { value: '*', label: 'All files' },
  { value: 'sql', label: 'SQL dumps (.sql)' },
  { value: 'dump', label: 'PostgreSQL dumps (.dump)' },
  { value: 'gz', label: 'Gzip archives (.gz)' },
  { value: 'bak', label: 'MSSQL backups (.bak)' },
  { value: 'bson', label: 'MongoDB dumps (.bson)' },
]

export const retentionApi = {
  getAll: async () => {
    const res = await request<{ success: boolean; data: RetentionConfig[] }>('/retention', { method: 'GET' })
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
