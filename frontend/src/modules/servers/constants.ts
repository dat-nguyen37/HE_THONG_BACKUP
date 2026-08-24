export const SERVER_STATUS_MAP: Record<
  string,
  { label: string; color: string; dotColor: string }
> = {
  connected: {
    label: "Đã kết nối",
    color: "text-green-500",
    dotColor: "bg-green-500",
  },
  error: { label: "Lỗi", color: "text-error", dotColor: "bg-error" },
  disconnected: {
    label: "Mất kết nối",
    color: "text-on-surface-variant",
    dotColor: "bg-gray-400",
  },
};

export const CONTAINER_STATE_MAP: Record<
  string,
  { label: string; color: string; dotColor: string }
> = {
  running: {
    label: "Running",
    color: "text-green-500",
    dotColor: "bg-green-500",
  },
  exited: {
    label: "Stopped",
    color: "text-red-500",
    dotColor: "bg-red-500",
  },
  paused: {
    label: "Paused",
    color: "text-yellow-500",
    dotColor: "bg-yellow-500",
  },
  created: {
    label: "Created",
    color: "text-gray-500",
    dotColor: "bg-gray-400",
  },
  restarting: {
    label: "Restarting",
    color: "text-blue-500",
    dotColor: "bg-blue-500",
  },
};

export const CONTAINER_FILTERS = [
  "all",
  "running",
  "exited",
  "paused",
] as const;

export const ITEMS_PER_PAGE = 10;
