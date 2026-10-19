import { StatusTone } from "../../shared/constants/status";

/** Trạng thái container — "running" là trạng thái tốt nên dùng tone success (khác job đang chạy) */
export const CONTAINER_STATE: Record<string, { label: string; tone: StatusTone }> = {
  running: { label: "Đang chạy", tone: "success" },
  exited: { label: "Đã dừng", tone: "neutral" },
  paused: { label: "Tạm dừng", tone: "warning" },
  restarting: { label: "Đang khởi động lại", tone: "running" },
  created: { label: "Mới tạo", tone: "neutral" },
  dead: { label: "Hỏng", tone: "error" },
};

export const CONTAINER_FILTERS = [
  { key: "all", label: "Tất cả" },
  { key: "running", label: "Đang chạy" },
  { key: "exited", label: "Đã dừng" },
  { key: "paused", label: "Tạm dừng" },
] as const;

export type ContainerFilter = (typeof CONTAINER_FILTERS)[number]["key"];

export const CONTAINERS_PER_PAGE = 10;

export const AUTH_TYPE_LABEL: Record<string, string> = {
  password: "Mật khẩu",
  key: "Private key",
};
