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
const CUSTOM = "__custom__";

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
  const [customCron, setCustomCron] = useState("0 2 * * *");
  const [error, setError] = useState<string | null>(null);

  const cron = preset === CUSTOM ? customCron.trim() : preset;
  const cronDescription = describeCron(cron);
  const cronLooksValid = cron.split(/\s+/).length === 5;
  const targets = kind === "db" ? connections : jobs;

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

        <Field label="Tần suất" required hint={cronLooksValid ? cronDescription : "Biểu thức cron cần đủ 5 trường: phút giờ ngày tháng thứ"} error={null}>
          {(id) => (
            <div className="flex flex-col gap-2">
              <Select id={id} value={preset} onChange={(e) => setPreset(e.target.value)}>
                {CRON_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
                <option value={CUSTOM}>Tuỳ chỉnh (cron)…</option>
              </Select>
              {preset === CUSTOM && (
                <Input mono aria-label="Biểu thức cron" value={customCron} placeholder="30 1 * * *" onChange={(e) => setCustomCron(e.target.value)} invalid={!cronLooksValid} />
              )}
            </div>
          )}
        </Field>

        {error && <ErrorState variant="inline" title="Không tạo được lịch" message={error} />}
      </form>
    </Modal>
  );
}
