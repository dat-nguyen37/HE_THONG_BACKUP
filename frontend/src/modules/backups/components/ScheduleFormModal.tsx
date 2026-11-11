import { FormEvent, useState } from "react";
import { Connection } from "../../../services/connectionsApi";
import { JobConfig } from "../../../services/filesyncApi";
import { useCreateSchedule } from "../hooks/useBackups";
import Modal from "../../../shared/components/Modal";
import Button from "../../../shared/components/Button";
import Tabs from "../../../shared/components/Tabs";
import { Field, Input, Select } from "../../../shared/components/Field";
import { ErrorState } from "../../../shared/components/States";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { describeCron } from "../../../shared/utils/format";
import { getDbTypeConfig } from "../../../shared/types";
import { CRON_PRESETS } from "../constants";

type Kind = "db" | "file";
type CustomMode = "daily" | "weekly" | "monthly" | "manual";
const CUSTOM = "__custom__";

const WEEKDAY_OPTIONS = [
  { value: 1, label: "T2" },
  { value: 2, label: "T3" },
  { value: 3, label: "T4" },
  { value: 4, label: "T5" },
  { value: 5, label: "T6" },
  { value: 6, label: "T7" },
  { value: 0, label: "CN" },
];

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

function buildCustomCron(
  mode: CustomMode,
  hour: number,
  minute: number,
  weekdays: number[],
  day: string,
  month: string,
  manualCron: string,
): string {
  if (mode === "manual") return manualCron.trim();
  if (mode === "daily") return `${minute} ${hour} * * *`;
  if (mode === "weekly") {
    if (weekdays.length === 0) return "";
    const sorted = [...weekdays].sort((a, b) => (a === 0 ? 7 : a) - (b === 0 ? 7 : b));
    let dow = sorted.join(",");
    if (sorted.length === 7) dow = "*";
    else if (sorted.join(",") === "1,2,3,4,5") dow = "1-5";
    return `${minute} ${hour} * * ${dow}`;
  }
  return `${minute} ${hour} ${day} ${month} *`;
}

interface Props {
  open: boolean;
  initialKind: Kind;
  connections: Connection[];
  jobs: JobConfig[];
  onClose: () => void;
}

export default function ScheduleFormModal(props: Props) {
  return props.open ? <ScheduleForm key={props.initialKind} {...props} /> : null;
}

function ScheduleForm({ initialKind, connections, jobs, onClose }: Props) {
  const toast = useToast();
  const createMutation = useCreateSchedule();
  const [kind, setKind] = useState<Kind>(initialKind);
  const [targetId, setTargetId] = useState("");
  const [name, setName] = useState("");
  const [preset, setPreset] = useState(CRON_PRESETS[0].value);
  const [customMode, setCustomMode] = useState<CustomMode>("daily");
  const [customHour, setCustomHour] = useState(2);
  const [customMinute, setCustomMinute] = useState(0);
  const [customWeekdays, setCustomWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [customDay, setCustomDay] = useState("1");
  const [customMonth, setCustomMonth] = useState("*");
  const [manualCron, setManualCron] = useState("0 2 * * *");
  const [error, setError] = useState<string | null>(null);

  const customCron = buildCustomCron(customMode, customHour, customMinute, customWeekdays, customDay, customMonth, manualCron);
  const cron = preset === CUSTOM ? customCron : preset;
  const cronDescription = describeCron(cron);
  const cronLooksValid = cron.split(/\s+/).filter(Boolean).length === 5;
  const targets = kind === "db" ? connections : jobs;

  function toggleWeekday(dayVal: number) {
    setCustomWeekdays((prev) => (prev.includes(dayVal) ? prev.filter((d) => d !== dayVal) : [...prev, dayVal]));
  }

  function pickTarget(id: string) {
    setTargetId(id);
    // Gợi ý tên lịch theo đối tượng được chọn
    if (!name) {
      const label = kind === "db" ? connections.find((c) => c.id === id)?.name : jobs.find((j) => j.id === id)?.name;
      if (label) setName(kind === "db" ? `Sao lưu ${label}` : `Đồng bộ ${label}`);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    createMutation.mutate(
      {
        type: kind,
        connectionId: kind === "db" ? targetId : undefined,
        filesyncJobId: kind === "file" ? targetId : undefined,
        name: name.trim(),
        cronExpression: cron,
      },
      {
        onSuccess: () => {
          toast.success(`Đã tạo lịch "${name.trim()}" — ${cronDescription}`);
          onClose();
        },
        onError: (err) => setError(errorMessage(err, "Tạo lịch thất bại")),
      },
    );
  }

  const isValid = !!targetId && !!name.trim() && cronLooksValid;

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!createMutation.isPending}
      title="Tạo lịch chạy tự động"
      description="Lịch chạy theo giờ Việt Nam (Asia/Ho_Chi_Minh)."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={createMutation.isPending}>
            Huỷ
          </Button>
          <Button variant="primary" type="submit" form="schedule-form" loading={createMutation.isPending} disabled={!isValid}>
            Tạo lịch
          </Button>
        </>
      }
    >
      <form id="schedule-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Tabs<Kind>
          variant="segment"
          tabs={[
            { key: "db", label: "Sao lưu CSDL", icon: "backup" },
            { key: "file", label: "Đồng bộ file", icon: "sync_alt" },
          ]}
          active={kind}
          onChange={(k) => {
            setKind(k);
            setTargetId("");
            setName("");
          }}
        />

        <Field label={kind === "db" ? "CSDL" : "Công việc đồng bộ"} required hint={targets.length === 0 ? (kind === "db" ? "Chưa có kết nối CSDL nào." : "Chưa có công việc đồng bộ — tạo ở tab Đồng bộ file.") : undefined}>
          {(id) => (
            <Select id={id} value={targetId} onChange={(e) => pickTarget(e.target.value)} disabled={targets.length === 0}>
              <option value="">{kind === "db" ? "Chọn CSDL" : "Chọn công việc"}</option>
              {kind === "db"
                ? connections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {getDbTypeConfig(c.type).label}
                    </option>
                  ))
                : jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.name}
                    </option>
                  ))}
            </Select>
          )}
        </Field>

        <Field label="Tên lịch" required>
          {(id) => <Input id={id} value={name} placeholder={kind === "db" ? "VD: Sao lưu ERP hằng đêm" : "VD: Chép log mỗi giờ"} onChange={(e) => setName(e.target.value)} />}
        </Field>

        <Field
          label="Tần suất"
          required
          hint={
            preset === CUSTOM && customMode === "weekly" && customWeekdays.length === 0
              ? "Chọn ít nhất một thứ trong tuần."
              : !cronLooksValid
                ? "Biểu thức cron cần đủ 5 trường: phút giờ ngày tháng thứ"
                : preset === CUSTOM
                  ? undefined
                  : cronDescription
          }
          error={null}
        >
          {(id) => (
            <div className="flex flex-col gap-2.5">
              <Select id={id} value={preset} onChange={(e) => setPreset(e.target.value)}>
                {CRON_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
                <option value={CUSTOM}>Tuỳ chỉnh thời gian…</option>
              </Select>

              {preset === CUSTOM && (
                <div className="rounded-lg border border-outline-variant bg-surface-container-low p-3 flex flex-col gap-3">
                  {/* Chọn chu kỳ */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(
                      [
                        { key: "daily", label: "Hằng ngày" },
                        { key: "weekly", label: "Theo tuần" },
                        { key: "monthly", label: "Ngày / tháng" },
                        { key: "manual", label: "Nhập cron" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setCustomMode(m.key)}
                        className={`px-2.5 py-1.5 rounded-md text-label-md font-medium border transition-colors ${
                          customMode === m.key
                            ? "bg-primary text-on-primary border-primary"
                            : "bg-surface text-on-surface-variant border-outline-variant hover:bg-surface-container"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {customMode === "manual" ? (
                    <Input
                      mono
                      aria-label="Biểu thức cron"
                      value={manualCron}
                      placeholder="30 1 * * *"
                      onChange={(e) => setManualCron(e.target.value)}
                      invalid={!cronLooksValid}
                    />
                  ) : (
                    <>
                      {/* Chọn Giờ : Phút */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="flex flex-col gap-1">
                          <label className="text-label-sm text-on-surface-variant">Giờ (0–23h)</label>
                          <Select value={String(customHour)} onChange={(e) => setCustomHour(Number(e.target.value))}>
                            {HOURS.map((h) => (
                              <option key={h} value={h}>
                                {String(h).padStart(2, "0")} giờ
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-label-sm text-on-surface-variant">Phút (0–59)</label>
                          <Select value={String(customMinute)} onChange={(e) => setCustomMinute(Number(e.target.value))}>
                            {MINUTES.map((m) => (
                              <option key={m} value={m}>
                                {String(m).padStart(2, "0")} phút
                              </option>
                            ))}
                          </Select>
                        </div>
                      </div>

                      {/* Chọn thứ trong tuần */}
                      {customMode === "weekly" && (
                        <div className="flex flex-col gap-1.5">
                          <label className="text-label-sm text-on-surface-variant">Chạy vào các thứ</label>
                          <div className="flex flex-wrap gap-1.5">
                            {WEEKDAY_OPTIONS.map((w) => {
                              const active = customWeekdays.includes(w.value);
                              return (
                                <button
                                  key={w.value}
                                  type="button"
                                  onClick={() => toggleWeekday(w.value)}
                                  className={`min-w-[40px] px-2.5 py-1.5 rounded-md text-label-md font-medium border transition-colors ${
                                    active
                                      ? "bg-primary/15 text-primary border-primary"
                                      : "bg-surface text-on-surface-variant border-outline-variant hover:bg-surface-container"
                                  }`}
                                >
                                  {w.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Chọn ngày / tháng */}
                      {customMode === "monthly" && (
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="flex flex-col gap-1">
                            <label className="text-label-sm text-on-surface-variant">Ngày trong tháng</label>
                            <Select value={customDay} onChange={(e) => setCustomDay(e.target.value)}>
                              <option value="*">Mọi ngày</option>
                              {DAYS.map((d) => (
                                <option key={d} value={String(d)}>
                                  Ngày {d}
                                </option>
                              ))}
                            </Select>
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-label-sm text-on-surface-variant">Tháng</label>
                            <Select value={customMonth} onChange={(e) => setCustomMonth(e.target.value)}>
                              <option value="*">Mọi tháng</option>
                              {MONTHS.map((m) => (
                                <option key={m} value={String(m)}>
                                  Tháng {m}
                                </option>
                              ))}
                            </Select>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* Xem trước kết quả lịch & mã cron tự sinh */}
                  {cronLooksValid && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant text-body-sm">
                      <span className="text-on-surface font-medium">{cronDescription}</span>
                      <code className="font-mono text-xs px-2 py-0.5 rounded bg-surface-container text-on-surface-variant border border-outline-variant">
                        {cron}
                      </code>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </Field>

        {error && <ErrorState variant="inline" title="Không tạo được lịch" message={error} />}
      </form>
    </Modal>
  );
}
