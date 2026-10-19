export const SERVER_STATUS_MAP: Record<
  string,
  { label: string; color: string; dotColor: string }
> = {
  connected: {
    label: "Đã kết nối",
    color: "text-success",
    dotColor: "bg-success",
  },
  error: { label: "Lỗi", color: "text-error", dotColor: "bg-error" },
  disconnected: {
    label: "Mất kết nối",
    color: "text-on-surface-variant",
    dotColor: "bg-outline",
  },
};

export const CONTAINER_STATE_MAP: Record<
  string,
  { label: string; color: string; dotColor: string }
> = {
  running: {
    label: "Running",
    color: "text-success",
    dotColor: "bg-success",
  },
  exited: {
    label: "Stopped",
    color: "text-error",
    dotColor: "bg-error",
  },
  paused: {
    label: "Paused",
    color: "text-warning",
    dotColor: "bg-warning",
  },
  created: {
    label: "Created",
    color: "text-outline",
    dotColor: "bg-outline",
  },
  restarting: {
    label: "Restarting",
    color: "text-primary",
    dotColor: "bg-primary",
  },
};

export const CONTAINER_FILTERS = [
  "all",
  "running",
  "exited",
  "paused",
] as const;

export const ITEMS_PER_PAGE = 10;
