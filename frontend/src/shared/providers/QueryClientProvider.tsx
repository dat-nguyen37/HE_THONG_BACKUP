import { QueryClient, QueryClientProvider as TanStackQueryClientProvider } from '@tanstack/react-query'

// Singleton để AuthContext (nằm ngoài provider) có thể xoá cache khi đăng xuất
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000, // 30 seconds
      gcTime: 5 * 60 * 1000, // 5 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

interface Props {
  children: React.ReactNode
}

export default function QueryClientProvider({ children }: Props) {
  return (
    <TanStackQueryClientProvider client={queryClient}>
      {children}
    </TanStackQueryClientProvider>
  )
}
