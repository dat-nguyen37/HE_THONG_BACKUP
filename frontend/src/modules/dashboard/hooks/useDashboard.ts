import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  dashboardApi,
  DashboardOverview,
  RecentActivity,
  StorageByConnection,
  ConnectionHealthSummary,
  DashboardInsights,
} from '../../../services/dashboardApi'

/** Xu hướng sao lưu, tỉ lệ thành công, lịch sắp chạy, đồng bộ — đổi khoảng ngày giữ dữ liệu cũ tới khi có mới */
export function useDashboardInsights(days: number) {
  return useQuery<DashboardInsights>({
    queryKey: ['dashboard', 'insights', days],
    queryFn: () => dashboardApi.getInsights(days),
    placeholderData: keepPreviousData,
  })
}

export function useDashboardOverview() {
  return useQuery<DashboardOverview>({
    queryKey: ['dashboard', 'overview'],
    queryFn: dashboardApi.getOverview,
  })
}

export function useRecentActivity(limit = 5) {
  return useQuery<RecentActivity[]>({
    queryKey: ['dashboard', 'recent-activity', limit],
    queryFn: () => dashboardApi.getRecentActivity(limit),
  })
}

export function useStorageByConnection() {
  return useQuery<StorageByConnection[]>({
    queryKey: ['dashboard', 'storage-by-connection'],
    queryFn: dashboardApi.getStorageByConnection,
  })
}


export function useHealthSummary() {
  return useQuery<ConnectionHealthSummary>({
    queryKey: ['dashboard', 'health'],
    queryFn: dashboardApi.getHealthSummary,
  })
}
