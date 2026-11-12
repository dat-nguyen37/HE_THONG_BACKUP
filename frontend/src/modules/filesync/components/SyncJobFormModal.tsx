import { FormEvent, KeyboardEvent, useState } from "react";
import { CloudSource, ConflictStrategy, JobConfig } from "../../../services/filesyncApi";
import { useCreateJobConfig, useUpdateJobConfig } from "../hooks/useFileSync";
import Modal from "../../../shared/components/Modal";
import Button from "../../../shared/components/Button";
import { Field, Input, Select, Switch } from "../../../shared/components/Field";
import { ErrorState } from "../../../shared/components/States";
import Icon from "../../../shared/components/Icon";
import { errorMessage, useToast } from "../../../shared/providers/ToastProvider";
import { cn } from "../../../shared/utils/cn";
import { CONFLICT_STRATEGIES, FILE_TYPE_SUGGESTIONS, targetTypeLabel } from "../constants";

interface Props {
  open: boolean;
  editing: JobConfig | null;
  sources: CloudSource[];
  onClose: () => void;
}

interface FormState {
  name: string;
  source_id: string;
  source_path: string;
  dest_id: string;
  dest_path: string;
  /** Rỗng = mọi file */
  file_types: string[];
  delete_after_sync: boolean;
  create_dest_dir: boolean;
  conflict_strategy: ConflictStrategy;
}

function initial(job: JobConfig | null, sources: CloudSource[]): FormState {
  if (job) {
    return {
      name: job.name,
      source_id: job.source_id,
      source_path: job.source_path,
      dest_id: job.dest_id,
      dest_path: job.dest_path,
      file_types: job.file_types.filter((t) => t !== "*"),
      delete_after_sync: job.delete_after_sync,
      create_dest_dir: job.create_dest_dir ?? false,
      conflict_strategy: job.conflict_strategy,
    };
  }
  return {
    name: "",
    source_id: sources[0]?.id ?? "",
    source_path: "/",
    dest_id: sources[1]?.id ?? "",
    dest_path: "/",
    file_types: [],
    delete_after_sync: false,
    create_dest_dir: false,
    conflict_strategy: "skip",
  };
}

export default function SyncJobFormModal(props: Props) {
  return props.open ? <JobForm key={props.editing?.id ?? "new"} {...props} /> : null;
}

function normalizeSyncPath(raw: string): string {
  const n = (raw || "/").trim().replace(/\\/g, "/").replace(/\/+/g, "/");
  if (!n || n === "/") return "/";
  if (/^[a-zA-Z]:\/$/.test(n)) return n;
  if (/^[a-zA-Z]:$/.test(n)) return `${n}/`;
  return n.replace(/\/+$/, "") || "/";
}

function JobForm({ editing, sources, onClose }: Props) {
  const toast = useToast();
  const createMutation = useCreateJobConfig();
  const updateMutation = useUpdateJobConfig();
  const [form, setForm] = useState<FormState>(() => initial(editing, sources));
  const [typeInput, setTypeInput] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isEdit = !!editing;
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function addType(raw: string) {
    const t = raw.trim();
    if (!t || t === "*") return;
    setForm((f) => (f.file_types.includes(t) ? f : { ...f, file_types: [...f.file_types, t] }));
    setTypeInput("");
  }

  function removeType(t: string) {
    setForm((f) => ({ ...f, file_types: f.file_types.filter((x) => x !== t) }));
  }

  function onTypeKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === "," || e.key === " ") {
      e.preventDefault();
      addType(typeInput);
    } else if (e.key === "Backspace" && !typeInput && form.file_types.length) {
      removeType(form.file_types[form.file_types.length - 1]);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    const data = {
      ...form,
      source_path: normalizeSyncPath(form.source_path),
      dest_path: normalizeSyncPath(form.dest_path),
      file_types: form.file_types.length ? form.file_types : ["*"],
    };
    const done = () => {
      toast.success(isEdit ? `Đã cập nhật "${form.name}"` : `Đã tạo công việc "${form.name}"`);
      onClose();
    };
    const onError = (err: unknown) => setSubmitError(errorMessage(err, "Lưu thất bại"));
    if (editing) updateMutation.mutate({ id: editing.id, data }, { onSuccess: done, onError });
    else createMutation.mutate(data, { onSuccess: done, onError });
  }

  const sameTarget =
    !!form.source_id &&
    form.source_id === form.dest_id &&
    normalizeSyncPath(form.source_path) === normalizeSyncPath(form.dest_path);
  const isValid = !!form.name.trim() && !!form.source_id && !!form.dest_id && !sameTarget;
  const suggestions = FILE_TYPE_SUGGESTIONS.filter((s) => !form.file_types.includes(s));

  const targetOptions = sources.map((s) => (
    <option key={s.id} value={s.id}>
      {s.name} ({targetTypeLabel(s.type)})
    </option>
  ));

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!isSubmitting}
      size="lg"
      title={isEdit ? "Sửa công việc đồng bộ" : "Tạo công việc đồng bộ"}
      description="Chép file từ kho nguồn sang kho đích; file lớn được chép từng phần và tự chép tiếp khi mất mạng."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Huỷ
          </Button>
          <Button variant="primary" type="submit" form="sync-job-form" loading={isSubmitting} disabled={!isValid}>
            {isEdit ? "Lưu thay đổi" : "Tạo công việc"}
          </Button>
        </>
      }
    >
      <form id="sync-job-form" onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Field label="Tên công việc" required>
          {(id) => <Input id={id} value={form.name} placeholder="VD: Chép backup SQL sang NAS" onChange={(e) => set("name", e.target.value)} />}
        </Field>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-start">
          <fieldset className="flex flex-col gap-3 rounded-md border border-outline-variant p-3">
            <legend className="px-1 text-label-md text-on-surface-variant">Nguồn</legend>
            <Field label="Kho" required>
              {(id) => (
                <Select id={id} value={form.source_id} onChange={(e) => set("source_id", e.target.value)}>
                  <option value="">Chọn kho</option>
                  {targetOptions}
                </Select>
              )}
            </Field>
            <Field label="Thư mục">
              {(id) => <Input id={id} mono value={form.source_path} placeholder="/backups/daily" onChange={(e) => set("source_path", e.target.value)} />}
            </Field>
          </fieldset>
          <Icon name="arrow_forward" size={24} className="hidden md:block text-outline self-center mt-6" />
          <fieldset className="flex flex-col gap-3 rounded-md border border-outline-variant p-3">
            <legend className="px-1 text-label-md text-on-surface-variant">Đích</legend>
            <Field label="Kho" required>
              {(id) => (
                <Select id={id} value={form.dest_id} onChange={(e) => set("dest_id", e.target.value)}>
                  <option value="">Chọn kho</option>
                  {targetOptions}
                </Select>
              )}
            </Field>
            <Field label="Thư mục">
              {(id) => <Input id={id} mono value={form.dest_path} placeholder="/archive" onChange={(e) => set("dest_path", e.target.value)} />}
            </Field>
          </fieldset>
        </div>
        {sameTarget && <ErrorState variant="inline" title="Nguồn và đích trùng nhau" message="Chọn kho hoặc thư mục đích khác." />}

        <Field label="Kiểu file" hint="Để trống = chép mọi file. Nhấn Enter để thêm; hỗ trợ mẫu như *.sql hoặc backup_*.gz.">
          {(id) => (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-1.5 min-h-9 rounded-md border border-outline-variant bg-surface-container-lowest px-2 py-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                {form.file_types.length === 0 && !typeInput && <span className="text-body-sm text-on-surface-variant px-1">Mọi file</span>}
                {form.file_types.map((t) => (
                  <span key={t} className="inline-flex items-center gap-1 h-6 pl-2 pr-1 rounded-sm bg-surface-container-highest text-body-sm font-mono text-on-surface">
                    {t}
                    <button type="button" aria-label={`Bỏ ${t}`} onClick={() => removeType(t)} className="text-outline hover:text-on-surface">
                      <Icon name="close" size={14} />
                    </button>
                  </span>
                ))}
                <input
                  id={id}
                  value={typeInput}
                  onChange={(e) => setTypeInput(e.target.value)}
                  onKeyDown={onTypeKey}
                  onBlur={() => addType(typeInput)}
                  placeholder={form.file_types.length ? "" : ".sql, *.bak…"}
                  className="flex-1 min-w-[90px] bg-transparent outline-none text-body-sm font-mono text-on-surface placeholder:text-outline"
                />
              </div>
              {suggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => addType(s)}
                      className="h-6 px-2 rounded-sm border border-dashed border-outline-variant text-body-sm font-mono text-on-surface-variant hover:border-primary hover:text-primary"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </Field>

        <Field label="Khi file đã tồn tại ở đích">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup">
            {CONFLICT_STRATEGIES.map((c) => {
              const on = form.conflict_strategy === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => set("conflict_strategy", c.value)}
                  className={cn(
                    "text-left rounded-md border px-3 py-2 transition-colors",
                    on ? "border-primary bg-primary/10" : "border-outline-variant hover:bg-surface-container-high",
                  )}
                >
                  <span className={cn("block text-label-lg", on ? "text-primary" : "text-on-surface")}>{c.label}</span>
                  <span className="block text-body-sm text-on-surface-variant">{c.description}</span>
                </button>
              );
            })}
          </div>
        </Field>

        <Switch
          checked={form.create_dest_dir}
          onChange={(v) => set("create_dest_dir", v)}
          label="Tự tạo thư mục đích nếu chưa có"
          description="Tự động tạo thư mục đích (kể cả nhiều cấp) trên Windows, Ubuntu/Linux, FTP, S3 hoặc Google Drive nếu chưa tồn tại."
        />

        <Switch
          checked={form.delete_after_sync}
          onChange={(v) => set("delete_after_sync", v)}
          danger
          label="Xoá file ở nguồn sau khi chép thành công"
          description="Chỉ xoá file đã chép xong và khớp dung lượng. Không hoàn tác được."
        />

        {submitError && <ErrorState variant="inline" title="Không lưu được" message={submitError} />}
      </form>
    </Modal>
  );
}
