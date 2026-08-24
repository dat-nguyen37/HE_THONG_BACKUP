import { useQuery } from '@tanstack/react-query'
import {
  dashboardApi,
  DashboardOverview,
  RecentActivity,
  StorageByConnection,
  StorageByTime,
  ConnectionHealthSummary,
} from '../../../services/dashboardApi'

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

export function useStorageByTime(days = 7) {
  return useQuery<StorageByTime[]>({
    queryKey: ['dashboard', 'storage-by-time', days],
    queryFn: () => dashboardApi.getStorageByTime(days),
  })
}

export function useHealthSummary() {
  return useQuery<ConnectionHealthSummary>({
    queryKey: ['dashboard', 'health'],
    queryFn: dashboardApi.getHealthSummary,
  })
}
