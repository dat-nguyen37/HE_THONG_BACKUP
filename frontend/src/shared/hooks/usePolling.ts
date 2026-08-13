import { useEffect, useRef, useCallback } from 'react'

interface UsePollingOptions {
  intervalMs: number
  enabled?: boolean
}

export function usePolling(callback: () => void | Promise<void>, { intervalMs, enabled = true }: UsePollingOptions) {
  const savedCallback = useRef(callback)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    savedCallback.current = callback
  }, [callback])

  const stop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!enabled) {
      stop()
      return
    }

    // Execute immediately
    savedCallback.current()

    intervalRef.current = setInterval(() => {
      savedCallback.current()
    }, intervalMs)

    return stop
  }, [intervalMs, enabled, stop])

  return { stop }
}
