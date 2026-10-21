/**
 * Thử lại khi lần chạy theo lịch thất bại: sau 5, 15, 30 phút (tối đa 3 lần),
 * nhưng không muộn hơn lần chạy chính kế tiếp của lịch.
 */
export const RETRY_DELAYS_MIN = [5, 15, 30];

export interface RetryPlan {
  /** true = sẽ thử lại; false = đã hết lượt (hoặc lỗi không đáng thử lại) */
  retry: boolean;
  nextRunAt: Date | null;
  retryAttempt: number;
}

export function planRetry(currentAttempt: number, now: Date, nextCronRun: Date | null, retryable = true): RetryPlan {
  if (!retryable || currentAttempt >= RETRY_DELAYS_MIN.length) {
    return { retry: false, nextRunAt: nextCronRun, retryAttempt: 0 };
  }
  const retryAt = new Date(now.getTime() + RETRY_DELAYS_MIN[currentAttempt] * 60_000);
  // Lần chạy chính sắp tới sớm hơn lần thử lại → để lần chạy chính lo, không thử lại riêng
  if (nextCronRun && nextCronRun <= retryAt) {
    return { retry: false, nextRunAt: nextCronRun, retryAttempt: 0 };
  }
  return { retry: true, nextRunAt: retryAt, retryAttempt: currentAttempt + 1 };
}
