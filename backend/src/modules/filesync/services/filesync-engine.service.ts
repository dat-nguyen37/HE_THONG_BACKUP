import filesyncSourceRepository from "../repositories/filesync-source.repository";
import filesyncRunRepository from "../repositories/filesync-run.repository";
import filesyncJobRepository from "../repositories/filesync-job.repository";
import { Transform } from "stream";
import { pipeline } from "stream/promises";
import { createSourceConnector, isObjectStore } from "../connectors";
import { AppError } from "../../auth/types/auth.types";

export interface SyncResult {
  runId?: string;
  jobId: string;
  status: "completed" | "failed" | "partial";
  totalFiles: number;
  successFiles: number;
  failedFiles: number;
  errors: string[];
  logs: string[];
  duration: number;
}

async function listFilesRecursive(
  connector: any,
  path: string,
  addLog: (msg: string) => void,
  depth: number = 0,
): Promise<any[]> {
  const results: any[] = [];
  const items = await connector.listFiles(path);

  for (const item of items) {
    const itemPath = path === "/" ? `/${item.name}` : `${path}/${item.name}`;

    if (item.isDirectory) {
      // Thêm thư mục vào kết quả
      results.push({
        ...item,
        path: itemPath,
        isDirectory: true,
      });

      // Đệ quy liệt kê file trong thư mục con
      try {
        const subFiles = await listFilesRecursive(
          connector,
          itemPath,
          addLog,
          depth + 1,
        );
        results.push(...subFiles);
      } catch (err: any) {
        addLog(`    ⚠️ Không thể đọc thư mục: ${itemPath} - ${err.message}`);
      }
    } else {
      // Thêm file vào kết quả
      results.push({
        ...item,
        path: itemPath,
        isDirectory: false,
      });
    }
  }

  return results;
}

/** Chuẩn hoá đường dẫn: dấu "/" , bỏ "/" thừa cuối */
function normalizeDir(p: string | null | undefined): string {
  const n = (p || "/").replace(/\\/g, "/").replace(/\/+$/, "");
  return n === "" ? "/" : n;
}

/** Đường dẫn file tương đối so với thư mục nguồn (giữ cấu trúc thư mục con) */
export function relativeToSource(filePath: string, sourceDir: string): string {
  const base = normalizeDir(sourceDir);
  const full = filePath.replace(/\\/g, "/");
  const rel = base === "/" ? full : full.startsWith(base + "/") ? full.slice(base.length) : full;
  return rel.replace(/^\/+/, "");
}

export function joinRemote(dir: string | null | undefined, rel: string): string {
  const d = normalizeDir(dir);
  if (!dir) return rel;
  return d === "/" ? `/${rel}` : `${d}/${rel}`;
}

/**
 * Khớp tên file với 1 pattern loại file:
 * "*" tất cả · ".sql" / "*.sql" / "sql" theo đuôi · pattern có * ? → glob
 */
export function matchesFileType(fileName: string, pattern: string): boolean {
  const name = fileName.toLowerCase();
  const p = pattern.trim().toLowerCase();
  if (!p || p === "*") return true;
  if (p.startsWith("*.") && !p.slice(2).includes("*") && !p.includes("?")) return name.endsWith(p.slice(1));
  if (p.startsWith(".")) return name.endsWith(p);
  if (p.includes("*") || p.includes("?")) {
    const re = new RegExp(
      "^" + p.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$",
    );
    return re.test(name);
  }
  return name.endsWith(`.${p}`);
}

/** Tên mới khi trùng: a.txt → a_<ts>.txt, README → README_<ts> */
export function renameWithTimestamp(fileName: string, timestamp: string): string {
  const dot = fileName.lastIndexOf(".");
  if (dot <= 0) return `${fileName}_${timestamp}`;
  return `${fileName.slice(0, dot)}_${timestamp}${fileName.slice(dot)}`;
}

/** Tạo thư mục cha ở đích nếu cần (S3 không có thư mục thật) */
async function ensureDestDir(
  connector: any,
  destType: string,
  dir: string,
  created: Set<string>,
): Promise<void> {
  const d = normalizeDir(dir);
  if (isObjectStore(destType) || d === "/" || created.has(d)) return;

  if (destType === "ftp") {
    await connector.mkdir(d); // ensureDir của basic-ftp tạo đệ quy
  } else {
    // SFTP mkdir không đệ quy → tạo từng cấp
    const parts = d.split("/").filter(Boolean);
    let current = d.startsWith("/") ? "" : ".";
    for (const part of parts) {
      current = current === "." ? part : `${current}/${part}`;
      if (created.has(current)) continue;
      if (!(await connector.exists(current))) {
        await connector.mkdir(current);
      }
      created.add(current);
    }
  }
  created.add(d);
}

/** Lỗi không nên thử lại (dữ liệu sai, file nguồn không tồn tại...) */
export class NonRetryableCopyError extends Error {}

const COPY_MAX_ATTEMPTS = 4;
const COPY_RETRY_BASE_MS = 2000;

function isRetryableCopyError(err: any): boolean {
  if (err instanceof NonRetryableCopyError) return false;
  if (err?.retryable === false) return false; // connector đã phân loại (vd. Google Drive 403/404)
  const msg = String(err?.message || err || "");
  // File nguồn không tồn tại / không có quyền → thử lại cũng vô ích
  if (/no such file|not found|NoSuchKey|permission denied|access denied|\b550\b/i.test(msg)) return false;
  if (err?.code === 2 || err?.code === 3 || err?.name === "NoSuchKey") return false;
  return true;
}

/** Thông tin đi kèm file .part để biết có được nối tiếp hay không */
interface PartInfo {
  sourcePath: string;
  size: number;
  modifiedAt: string | null;
}

async function readPartInfo(destConnector: any, infoPath: string): Promise<PartInfo | null> {
  try {
    if ((await destConnector.getSize(infoPath)) === null) return null;
    const { stream, done } = await destConnector.openReadStream(infoPath);
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    await done;
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  }
}

/**
 * Sau khi đổi tên .part → tên thật: đảm bảo không còn file tạm ở đích.
 * Xoá thử vài lần (Windows có thể khoá file thêm chốc lát) và ghi log nếu vẫn sót,
 * thay vì nuốt lỗi im lặng như trước.
 */
async function removeLeftoverTempFiles(
  destConnector: any,
  partPath: string,
  infoPath: string,
  log: (msg: string) => void,
): Promise<void> {
  for (const path of [partPath, infoPath]) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      const size = await destConnector.getSize(path).catch(() => null);
      if (size === null) break; // không còn tồn tại
      try {
        await destConnector.deleteFile(path);
        break;
      } catch (err: any) {
        if (attempt === 3) {
          log(`    ⚠️ Không xoá được file tạm ${path}: ${err?.message || err}`);
        } else {
          await new Promise((r) => setTimeout(r, 1000 * attempt));
        }
      }
    }
  }
}

export interface StreamCopyOptions {
  /** Kích thước file nguồn (từ listing) — bắt buộc để nối tiếp */
  expectedSize?: number;
  /** Thời gian sửa file nguồn — để phát hiện nguồn đã thay đổi so với .part cũ */
  sourceModifiedAt?: Date | string | null;
  /** Kết nối lại nguồn + đích trước khi thử lại */
  reconnect?: () => Promise<void>;
  /** Ghi log tiến trình thử lại / nối tiếp */
  log?: (msg: string) => void;
  /** Báo tiến trình byte đã chép theo thời gian thực */
  onProgress?: (transferredBytes: number, totalBytes: number) => void;
  maxAttempts?: number;
  retryBaseMs?: number;
}

/**
 * Chép 1 file từ nguồn sang đích bằng stream (RAM không phụ thuộc kích thước file).
 * - SFTP/FTP: ghi vào "<tên>.part", kiểm tra kích thước rồi mới đổi tên → đích không bao giờ
 *   có file dở dang mang tên thật.
 * - Đứt mạng giữa chừng: kết nối lại và CHÉP TIẾP từ byte đang dở (tối đa maxAttempts lần).
 *   Nếu vẫn lỗi, giữ lại .part + .part.json để lần chạy sau nối tiếp.
 *   .part.json lưu kích thước + thời gian sửa của nguồn; nguồn đã đổi → chép lại từ đầu.
 * - S3: multipart upload (SDK tự thử lại từng phần; object chỉ xuất hiện khi mọi phần thành công).
 * Trả về số byte của file đích.
 */
export async function streamCopyFile(
  sourceConnector: any,
  destConnector: any,
  destType: string,
  sourcePath: string,
  destPath: string,
  options: StreamCopyOptions = {},
): Promise<number> {
  const useTempFile = !isObjectStore(destType);
  const targetPath = useTempFile ? `${destPath}.part` : destPath;
  const infoPath = `${destPath}.part.json`;
  const knownSize = options.expectedSize && options.expectedSize > 0 ? options.expectedSize : undefined;
  const canResume = useTempFile && knownSize !== undefined;
  const maxAttempts = options.maxAttempts ?? COPY_MAX_ATTEMPTS;
  const retryBaseMs = options.retryBaseMs ?? COPY_RETRY_BASE_MS;
  const log = options.log || (() => {});
  const partInfo: PartInfo = {
    sourcePath,
    size: knownSize ?? -1,
    modifiedAt: options.sourceModifiedAt ? new Date(options.sourceModifiedAt).toISOString() : null,
  };

  const cleanupPart = async () => {
    if (!useTempFile) return;
    await destConnector.deleteFile(targetPath).catch(() => {});
    await destConnector.deleteFile(infoPath).catch(() => {});
  };

  for (let attempt = 1; ; attempt++) {
    try {
      // 1. Xác định vị trí bắt đầu: nối tiếp .part cũ nếu cùng phiên bản file nguồn
      let offset = 0;
      if (canResume) {
        const partSize = await destConnector.getSize(targetPath);
        if (partSize !== null && partSize > 0) {
          const saved = await readPartInfo(destConnector, infoPath);
          const sameSource =
            saved !== null &&
            saved.sourcePath === partInfo.sourcePath &&
            saved.size === partInfo.size &&
            saved.modifiedAt === partInfo.modifiedAt;
          if (sameSource && partSize < knownSize!) {
            offset = partSize;
            log(`    ↪️ Nối tiếp từ byte ${offset}/${knownSize}`);
          } else {
            await cleanupPart(); // .part của phiên bản nguồn khác / hỏng → làm lại từ đầu
          }
        }
        if (offset === 0) {
          await destConnector.uploadFile(infoPath, Buffer.from(JSON.stringify(partInfo)));
        }
      }

      // 2. Stream nguồn (từ offset) → đích (ghi tiếp tại offset)
      const { stream, done } = await sourceConnector.openReadStream(sourcePath, offset);
      let bytes = 0;
      let lastProgressReportTime = 0;
      if (options.onProgress) {
        options.onProgress(offset, knownSize || 0);
      }
      const counter = new Transform({
        transform(chunk, _enc, cb) {
          bytes += chunk.length;
          const now = Date.now();
          if (options.onProgress && now - lastProgressReportTime >= 500) {
            lastProgressReportTime = now;
            options.onProgress(offset + bytes, knownSize || 0);
          }
          cb(null, chunk);
        },
      });
      // Lỗi đọc nguồn → huỷ counter → phía upload cũng reject
      const piped = pipeline(stream, counter);
      const uploaded = destConnector.uploadFile(targetPath, counter, knownSize, offset);

      try {
        await Promise.all([piped, uploaded, done]);
      } catch (err) {
        stream.destroy();
        counter.destroy();
        // Chờ thao tác dở kết thúc (FTP chỉ chạy 1 lệnh/kết nối)
        await Promise.allSettled([piped, uploaded, done]);
        throw err;
      }

      // 3. Kiểm tra đủ byte rồi mới đổi tên thành tên thật
      const total = offset + bytes;
      if (knownSize !== undefined && total !== knownSize) {
        throw new NonRetryableCopyError(`Kích thước không khớp: nguồn ${knownSize} bytes, đã chép ${total} bytes`);
      }
      if (useTempFile) {
        const written = await destConnector.getSize(targetPath);
        if (written !== null && written !== total) {
          throw new NonRetryableCopyError(`Kích thước ở đích không khớp: ${written}/${total} bytes`);
        }
        await destConnector.rename(targetPath, destPath);
        await removeLeftoverTempFiles(destConnector, targetPath, infoPath, log);
      }
      return total;
    } catch (err: any) {
      const retryable = isRetryableCopyError(err);
      if (!retryable || attempt >= maxAttempts) {
        if (!retryable || !canResume) {
          await cleanupPart();
        } else {
          log(`    💾 Giữ lại ${targetPath} để lần chạy sau chép tiếp`);
        }
        throw err;
      }

      const waitMs = retryBaseMs * 2 ** (attempt - 1);
      log(`    ⚠️ Lỗi lần ${attempt}/${maxAttempts}: ${err.message} — thử lại sau ${waitMs / 1000}s`);
      await new Promise((r) => setTimeout(r, waitMs));
      if (options.reconnect) {
        try {
          await options.reconnect();
        } catch (reconnectErr: any) {
          log(`    ⚠️ Kết nối lại thất bại: ${reconnectErr.message}`);
        }
      }
    }
  }
}

const DISK_SPACE_TIMEOUT_MS = 15_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`quá ${ms / 1000}s không phản hồi`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

// Job đang chạy (chạy tay hoặc theo lịch) — không cho chạy chồng 1 job
const runningJobs = new Set<string>();

export interface ActiveFileProgress {
  fileName: string;
  fileSize: number;
  transferredBytes: number;
  status: "pending" | "running" | "completed" | "failed";
  errorMessage?: string;
}

export interface ActiveRunProgress {
  runId: string;
  jobId: string;
  jobName: string;
  status: "running" | "completed" | "failed" | "partial";
  startedAt: string;
  totalFiles: number;
  successFiles: number;
  failedFiles: number;
  logs: string[];
  errors: string[];
  files: ActiveFileProgress[];
  currentFileIndex: number;
}

// In-Memory cache lưu tiến trình thời gian thực của các job đang chạy
const activeRunsProgress = new Map<string, ActiveRunProgress>();

function getActiveRunProgress(runId: string): ActiveRunProgress | null {
  return activeRunsProgress.get(runId) || null;
}

function getActiveRunProgressByJobId(jobId: string): ActiveRunProgress | null {
  for (const prog of activeRunsProgress.values()) {
    if (prog.jobId === jobId) return prog;
  }
  return null;
}


/**
 * Chạy đồng bộ 1 job. Một job chỉ chạy 1 lần tại một thời điểm: 2 lần chạy chồng nhau
 * có thể cùng ghi 1 file đích, hoặc delete_after_sync xoá file nguồn khi lần kia đang đọc.
 */
async function runJobSync(job: any, userId: string): Promise<SyncResult> {
  if (runningJobs.has(job.id)) {
    throw new AppError(
      `Job "${job.name}" đang chạy, vui lòng đợi lần chạy hiện tại hoàn tất`,
      409,
      "JOB_ALREADY_RUNNING",
    );
  }
  runningJobs.add(job.id);
  try {
    return await runJobSyncUnlocked(job, userId);
  } finally {
    runningJobs.delete(job.id);
  }
}

/**
 * Khởi động đồng bộ chạy ngầm và trả ngay runId cho client kết nối SSE realtime
 */
async function startJobSync(job: any, userId: string): Promise<{ runId: string }> {
  if (runningJobs.has(job.id)) {
    throw new AppError(
      `Job "${job.name}" đang chạy, vui lòng đợi lần chạy hiện tại hoàn tất`,
      409,
      "JOB_ALREADY_RUNNING",
    );
  }

  const initialLogs = [
    "═══════════════════════════════════════════════",
    "🔄 [FileSync] BẮT ĐẦU ĐỒNG BỘ",
    "═══════════════════════════════════════════════",
  ];

  const run = await filesyncRunRepository.create({
    jobId: job.id,
    destinationId: null,
    status: "running",
    startedAt: new Date(),
    createdBy: userId || job.createdBy || job.created_by || null,
    totalFiles: 0,
    successFiles: 0,
    failedFiles: 0,
    logs: JSON.stringify(initialLogs),
  });

  await filesyncJobRepository.update(job.id, userId, {
    lastRunAt: new Date(),
    lastStatus: "running",
  }).catch(() => {});

  activeRunsProgress.set(run.id, {
    runId: run.id,
    jobId: job.id,
    jobName: job.name,
    status: "running",
    startedAt: new Date().toISOString(),
    totalFiles: 0,
    successFiles: 0,
    failedFiles: 0,
    logs: initialLogs,
    errors: [],
    files: [],
    currentFileIndex: 0,
  });

  runningJobs.add(job.id);

  // Chạy ngầm trong background
  void (async () => {
    try {
      const result = await runJobSyncUnlocked(job, userId, run);
      await filesyncJobRepository.update(job.id, userId, {
        lastStatus: result.status,
        lastLogs: result.logs,
      }).catch(() => {});
    } catch (err: any) {
      console.error(`Lỗi background sync job ${job.id}:`, err);
      await filesyncJobRepository.update(job.id, userId, {
        lastStatus: "failed",
        lastLogs: [err.message],
      }).catch(() => {});
    } finally {
      runningJobs.delete(job.id);
    }
  })();

  return { runId: run.id };
}

function isJobRunning(jobId: string): boolean {
  return runningJobs.has(jobId);
}

async function runJobSyncUnlocked(job: any, userId: string, preCreatedRun?: any): Promise<SyncResult> {
  const startTime = Date.now();
  const logs: string[] = [];
  const errors: string[] = [];
  const fileRecords: any[] = [];
  let filteredFilesCount = 0;
  let successCount = 0;
  let failCount = 0;
  let run: any = preCreatedRun || null;
  let sourceConnector: any = null;
  let destConnector: any = null;
  // Dữ liệu cũ có thể thiếu file_types → coi như lấy tất cả
  const fileTypes: string[] =
    Array.isArray(job.file_types) && job.file_types.length > 0 ? job.file_types : ["*"];

  let lastDbSaveTime = 0;
  const syncProgressToDb = async (force = false) => {
    if (!run) return;
    const now = Date.now();
    // Throttle cập nhật DB tối đa 1.5s một lần trừ khi force = true
    if (!force && now - lastDbSaveTime < 1500) return;
    lastDbSaveTime = now;
    try {
      await filesyncRunRepository.update(run.id, {
        totalFiles: filteredFilesCount,
        successFiles: successCount,
        failedFiles: failCount,
        duration: Date.now() - startTime,
        logs: JSON.stringify(logs),
        errors: JSON.stringify(errors),
      });
    } catch (saveErr) {
      console.error("Lỗi cập nhật tiến trình vào DB:", saveErr);
    }
  };

  const addLog = (msg: string) => {
    logs.push(msg);
    console.log(msg);
    void syncProgressToDb();
  };

  if (!run) {
    try {
      run = await filesyncRunRepository.create({
        jobId: job.id,
        destinationId: null,
        status: "running",
        startedAt: new Date(),
        createdBy: userId || job.createdBy || job.created_by || null,
        totalFiles: 0,
        successFiles: 0,
        failedFiles: 0,
        logs: JSON.stringify(logs),
      });
      console.log("✅ Đã khởi tạo FileSyncRun:", run?.id);
      await filesyncJobRepository.update(job.id, userId, {
        lastRunAt: new Date(),
        lastStatus: "running",
      }).catch(() => {});
    } catch (err: any) {
      console.error("❌ Không thể tạo bản ghi lịch sử FileSyncRun:", err);
    }
  }

  addLog("═══════════════════════════════════════════════");
  addLog("🔄 [FileSync] BẮT ĐẦU ĐỒNG BỘ");
  addLog("═══════════════════════════════════════════════");

  try {
    // Bước 1: Lấy nguồn
    addLog("");
    addLog("📋 BƯỚC 1: Lấy thông tin nguồn");
    const source = await filesyncSourceRepository.findById(
      job.source_id,
      userId,
    );
    if (!source) {
      addLog("  ❌ THẤT BẠI: Không tìm thấy nguồn");
      throw new Error("Không tìm thấy nguồn");
    }
    addLog(`  ✅ Nguồn: ${source.name} (${source.type})`);
    addLog(`  📁 Host: ${source.host || source.bucket}`);

    // Bước 2: Lấy đích
    addLog("");
    addLog("📋 BƯỚC 2: Lấy thông tin đích");
    const dest = await filesyncSourceRepository.findById(job.dest_id, userId);
    if (!dest) {
      addLog("  ❌ THẤT BẠI: Không tìm thấy đích");
      throw new Error("Không tìm thấy đích");
    }
    addLog(`  ✅ Đích: ${dest.name} (${dest.type})`);
    addLog(`  📁 Host: ${dest.host || dest.bucket}`);

    // Bước 3: Kết nối nguồn
    addLog("");
    addLog("🔌 BƯỚC 3: Kết nối nguồn");
    sourceConnector = createSourceConnector(source as any);

    try {
      await sourceConnector.connect();
      addLog("  ✅ Đã kết nối nguồn");
    } catch (err: any) {
      addLog(`  ❌ THẤT BẠI: Không thể kết nối nguồn - ${err.message}`);
      throw new Error(`Không thể kết nối nguồn: ${err.message}`);
    }

    // Bước 4: Liệt kê file đệ quy tại đường dẫn nguồn
    addLog("");
    addLog(`📂 BƯỚC 4: Liệt kê file tại: ${job.source_path || "/"}`);
    let files: any[] = [];
    try {
      files = await listFilesRecursive(
        sourceConnector,
        job.source_path || "/",
        addLog,
      );
      addLog(`  ✅ Tìm thấy ${files.length} file (bao gồm thư mục con)`);
    } catch (err: any) {
      addLog(`  ❌ THẤT BẠI: Không thể liệt kê file - ${err.message}`);
      addLog(`  ℹ️ Kiểm tra: Đường dẫn nguồn có tồn tại không?`);
      throw new Error(`Không thể liệt kê file: ${err.message}`);
    }

    // Bước 5: Lọc theo kiểu file (chỉ lọc file, giữ nguyên thư mục)
    addLog("");
    addLog(`🔍 BƯỚC 5: Lọc theo kiểu file: ${fileTypes.join(", ")}`);
    // Bỏ file tạm của lần chép dở (khi thư mục nguồn cũng từng là đích)
    let filteredFiles = files.filter(
      (f: any) => f.isDirectory || !/\.part(\.json)?$/.test(f.name),
    );
    if (!fileTypes.includes("*")) {
      filteredFiles = filteredFiles.filter((f: any) => {
        // Luôn giữ thư mục
        if (f.isDirectory) return true;
        return fileTypes.some((pattern: string) => matchesFileType(f.name, pattern));
      });
      addLog(`  ✅ Sau khi lọc: ${filteredFiles.length} file/thư mục`);
    } else {
      addLog("  ✅ Không lọc (chấp nhận tất cả file)");
    }
    // Chỉ đếm file (không tính thư mục)
    filteredFilesCount = filteredFiles.filter(
      (f: any) => !f.isDirectory,
    ).length;
    addLog(
      `  📊 Tổng file thực tế: ${filteredFilesCount} (bỏ qua ${filteredFiles.length - filteredFilesCount} thư mục)`,
    );

    // Khởi tạo danh sách file trong In-Memory cache để người dùng thấy ngay danh sách
    const initialFiles: ActiveFileProgress[] = filteredFiles
      .filter((f: any) => !f.isDirectory)
      .map((f: any) => ({
        fileName: f.name,
        fileSize: f.size || 0,
        transferredBytes: 0,
        status: "pending",
      }));

    if (run) {
      activeRunsProgress.set(run.id, {
        runId: run.id,
        jobId: job.id,
        jobName: job.name,
        status: "running",
        startedAt: new Date(startTime).toISOString(),
        totalFiles: filteredFilesCount,
        successFiles: 0,
        failedFiles: 0,
        logs,
        errors,
        files: initialFiles,
        currentFileIndex: 0,
      });
    }

    // Bước 6: Kết nối đích
    addLog("");
    addLog("🔌 BƯỚC 6: Kết nối đích");
    addLog(`  📁 Đường dẫn đích: ${job.dest_path}`);
    destConnector = createSourceConnector(dest as any);

    try {
      await destConnector.connect();
      addLog("  ✅ Đã kết nối đích");

      // Kiểm tra thư mục đích có tồn tại không
      addLog("");
      addLog("📂 BƯỚC 6.5: Kiểm tra thư mục đích");
      try {
        const destFiles = await destConnector.listFiles(job.dest_path || "/");
        addLog(
          `  ✅ Thư mục đích tồn tại - Tìm thấy ${destFiles.length} file/thư mục`,
        );
        destFiles.forEach((f: any) => {
          const size = f.size ? ` (${formatFileSize(f.size)})` : "";
          addLog(`    📄 ${f.name}${size}`);
        });
      } catch (err: any) {
        addLog(
          `  ❌ THẤT BẠI: Thư mục đích không tồn tại hoặc không thể truy cập`,
        );
        addLog(`  ℹ️ Chi tiết: ${err.message}`);
        addLog(`  ℹ️ Đường dẫn: ${job.dest_path}`);
        throw new Error(
          `Thư mục đích không tồn tại: ${job.dest_path} - ${err.message}`,
        );
      }
    } catch (err: any) {
      addLog(`  ❌ THẤT BẠI: Không thể kết nối đích - ${err.message}`);
      addLog(`  ℹ️ Kiểm tra: Endpoint, Access Key, Secret Key có đúng không?`);
      throw new Error(`Không thể kết nối đích: ${err.message}`);
    }

    // Bước 6.5: Dung lượng trống ở đích — file vượt phần còn trống bị đánh lỗi luôn, không chép dở rồi hỏng giữa chừng
    let destSpaceLeft = Infinity;
    const neededBytes = filteredFiles.reduce((sum: number, f: any) => sum + (f.isDirectory ? 0 : f.size || 0), 0);
    try {
      const space = await withTimeout<{ total: number; available: number; used: number }>(destConnector.getDiskSpace(job.dest_path || undefined), DISK_SPACE_TIMEOUT_MS);
      if (Number.isFinite(space.available)) {
        destSpaceLeft = space.available;
        addLog(`  💽 Đích còn trống ${formatFileSize(space.available)} · cần tối đa ${formatFileSize(neededBytes)}`);
        if (neededBytes > space.available) {
          addLog("  ⚠️ Có thể không đủ dung lượng — file vượt phần còn trống sẽ được đánh lỗi, không chép");
        }
      } else {
        addLog("  💽 Kho đích không giới hạn dung lượng");
      }
    } catch (err: any) {
      addLog(`  ℹ️ Không kiểm tra được dung lượng đích (${err.message}) — vẫn chép bình thường`);
    }

    // Bước 7: Sao chép file
    addLog("");
    addLog("📤 BƯỚC 7: Sao chép file đến đích");
    addLog(`  📁 Đường dẫn đích: ${job.dest_path}`);
    addLog(`  📄 Số file cần sao chép: ${filteredFilesCount}`);

    const syncedFiles: any[] = []; // Lưu file đã sync thành công
    const createdDirs = new Set<string>();
    const sourceRoot = job.source_path || "/";

    // Đứt mạng giữa chừng → mở lại cả 2 kết nối rồi chép tiếp
    const reconnectBoth = async () => {
      for (const connector of [sourceConnector, destConnector]) {
        await connector.disconnect().catch(() => {});
        await connector.connect();
      }
    };

    for (let i = 0; i < filteredFiles.length; i++) {
      const file = filteredFiles[i];
      const fileIndex = i + 1;
      const fileStartTime = Date.now();

      // Bỏ qua thư mục, chỉ copy file
      if (file.isDirectory) {
        addLog(
          `  📁 [${fileIndex}/${filteredFiles.length}] Tạo thư mục đích: ${file.name}`,
        );
        continue;
      }

      addLog("");
      addLog(
        `📄 [${fileIndex}/${filteredFiles.length}] Đang sao chép: ${file.name}`,
      );

      // Giữ cấu trúc thư mục con: <source>/a/x.txt → <dest>/a/x.txt
      // (trước đây làm phẳng → a/x.txt và b/x.txt ghi đè nhau)
      const relPath = relativeToSource(file.path || file.name, sourceRoot);
      let destPath = joinRemote(job.dest_path, relPath);

      // Cập nhật trạng thái file đang chạy vào RAM
      if (run) {
        const prog = activeRunsProgress.get(run.id);
        if (prog) {
          prog.currentFileIndex = fileIndex;
          const targetFile = prog.files.find((f) => f.fileName === file.name);
          if (targetFile) {
            targetFile.status = "running";
          }
        }
      }

      try {
        // Kiểm tra file trùng tên
        const destConn = destConnector as any;
        const exists = destConn.exists ? await destConn.exists(destPath) : false;
        if (exists) {
          addLog(`    ⚠️ File đã tồn tại ở đích`);
          switch (job.conflict_strategy) {
            case "skip":
              addLog(
                `  ⏭️ [${fileIndex}/${filteredFiles.length}] Bỏ qua (file đã tồn tại): ${file.name}`,
              );
              if (run) {
                const prog = activeRunsProgress.get(run.id);
                const targetFile = prog?.files.find((f) => f.fileName === file.name);
                if (targetFile) targetFile.status = "completed";
              }
              continue;
            case "rename": {
              const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
              const newName = renameWithTimestamp(file.name, timestamp);
              const relDir = relPath.includes("/") ? relPath.slice(0, relPath.lastIndexOf("/") + 1) : "";
              destPath = joinRemote(job.dest_path, `${relDir}${newName}`);
              addLog(`    📝 Đổi tên: ${file.name} → ${newName}`);
              break;
            }
            case "overwrite":
            default:
              addLog(`    🔄 Ghi đè file cũ`);
              break;
          }
        }

        if ((file.size || 0) > destSpaceLeft) {
          throw new Error(
            `Đích không đủ dung lượng: cần ${formatFileSize(file.size)}, còn ${formatFileSize(destSpaceLeft)}`,
          );
        }

        // Tạo thư mục con ở đích nếu cần
        const destDir = destPath.includes("/") ? destPath.slice(0, destPath.lastIndexOf("/")) : "";
        if (destDir) {
          await ensureDestDir(destConnector, dest.type, destDir, createdDirs);
        }

        // Chép bằng stream nguồn → đích (không nạp cả file vào RAM)
        const copiedBytes = await streamCopyFile(
          sourceConnector,
          destConnector,
          dest.type,
          file.path || file.name,
          destPath,
          {
            expectedSize: file.size,
            sourceModifiedAt: file.modifiedAt,
            reconnect: reconnectBoth,
            log: addLog,
            onProgress: (transferred) => {
              if (run) {
                const prog = activeRunsProgress.get(run.id);
                if (prog) {
                  const targetFile = prog.files.find((f) => f.fileName === file.name);
                  if (targetFile) {
                    targetFile.transferredBytes = transferred;
                    targetFile.status = "running";
                  }
                }
              }
            },
          },
        );
        addLog(`    ✅ Đã chép ${formatFileSize(copiedBytes)} → ${destPath}`);
        destSpaceLeft = Math.max(0, destSpaceLeft - (copiedBytes || file.size || 0));

        successCount++;
        syncedFiles.push(file); // Lưu file đã sync thành công
        addLog(
          `  ✅ [${fileIndex}/${filteredFiles.length}] Thành công: ${file.name}`,
        );

        if (run) {
          const prog = activeRunsProgress.get(run.id);
          if (prog) {
            prog.successFiles = successCount;
            const targetFile = prog.files.find((f) => f.fileName === file.name);
            if (targetFile) {
              targetFile.transferredBytes = copiedBytes || file.size || 0;
              targetFile.status = "completed";
            }
          }

          fileRecords.push({
            runId: run.id,
            jobId: job.id,
            sourceId: job.source_id || job.sourceId || null,
            fileName: file.name,
            fileSize: copiedBytes || file.size || 0,
            sourcePath: file.path || file.name,
            destPath: destPath,
            status: "completed",
            startedAt: new Date(fileStartTime),
            completedAt: new Date(),
          });
          void filesyncRunRepository.saveFiles([fileRecords[fileRecords.length - 1]]).catch(() => {});
        }
      } catch (err: any) {
        failCount++;
        addLog(
          `  ❌ [${fileIndex}/${filteredFiles.length}] Thất bại: ${file.name} - ${err.message}`,
        );
        errors.push(`Lỗi sao chép ${file.name}: ${err.message}`);

        if (run) {
          const prog = activeRunsProgress.get(run.id);
          if (prog) {
            prog.failedFiles = failCount;
            const targetFile = prog.files.find((f) => f.fileName === file.name);
            if (targetFile) {
              targetFile.status = "failed";
              targetFile.errorMessage = err.message;
            }
          }

          fileRecords.push({
            runId: run.id,
            jobId: job.id,
            sourceId: job.source_id || job.sourceId || null,
            fileName: file.name,
            fileSize: file.size || 0,
            sourcePath: file.path || file.name,
            destPath: destPath,
            status: "failed",
            errorMessage: err.message,
            startedAt: new Date(fileStartTime),
            completedAt: new Date(),
          });
          void filesyncRunRepository.saveFiles([fileRecords[fileRecords.length - 1]]).catch(() => {});
        }
      }
    }

    // Bước 7.5: Xóa file nguồn đã sync thành công (nếu được bật)
    if (job.delete_after_sync && syncedFiles.length > 0) {
      addLog("");
      addLog("🗑️ BƯỚC 7.5: Xóa file nguồn đã sync thành công");
      let deletedCount = 0;
      for (const file of syncedFiles) {
        try {
          const sourceConn = sourceConnector as any;
          await sourceConn.deleteFile(file.path || file.name);
          deletedCount++;
          addLog(`    ✅ Đã xóa: ${file.name}`);
        } catch (err: any) {
          addLog(`    ⚠️ Không thể xóa: ${file.name} - ${err.message}`);
        }
      }
      addLog(`  📊 Đã xóa ${deletedCount}/${syncedFiles.length} file từ nguồn`);
    }

    const duration = Date.now() - startTime;
    addLog("");
    addLog("═══════════════════════════════════════════════");
    addLog("✅ [FileSync] ĐỒNG BỘ HOÀN THÀNH");
    addLog(`  Thời gian: ${duration}ms`);
    addLog(`  Tổng file: ${filteredFilesCount}`);
    addLog(`  Thành công: ${successCount}`);
    addLog(`  Thất bại: ${failCount}`);
    addLog("═══════════════════════════════════════════════");

    const finalStatus =
      failCount > 0 ? (successCount > 0 ? "partial" : "failed") : "completed";

    if (run) {
      try {
        await filesyncRunRepository.update(run.id, {
          status: finalStatus,
          completedAt: new Date(),
          totalFiles: filteredFilesCount,
          successFiles: successCount,
          failedFiles: failCount,
          duration,
          logs: JSON.stringify(logs),
          errors: JSON.stringify(errors),
        });
      } catch (saveErr: any) {
        console.error("Lỗi khi lưu kết quả FileSyncRun vào DB:", saveErr);
      }
    }

    return {
      runId: run?.id,
      jobId: job.id,
      status: finalStatus,
      totalFiles: filteredFilesCount,
      successFiles: successCount,
      failedFiles: failCount,
      errors,
      logs,
      duration,
    };
  } catch (err: any) {
    const duration = Date.now() - startTime;
    addLog("");
    addLog("═══════════════════════════════════════════════");
    addLog("❌ [FileSync] ĐỒNG BỘ THẤT BẠI");
    addLog(`  Lỗi: ${err.message}`);
    addLog(`  Thời gian: ${duration}ms`);
    addLog("═══════════════════════════════════════════════");

    // Chốt trạng thái run (trước đây run kẹt "running" mãi khi lỗi)
    if (run) {
      try {
        await filesyncRunRepository.update(run.id, {
          status: "failed",
          completedAt: new Date(),
          totalFiles: filteredFilesCount,
          successFiles: 0,
          failedFiles: filteredFilesCount,
          duration,
          logs: JSON.stringify(logs),
          errors: JSON.stringify([...errors, err.message]),
        });
      } catch (saveErr: any) {
        console.error("Lỗi khi lưu kết quả FileSyncRun vào DB:", saveErr);
      }
    }

    return {
      runId: run?.id,
      jobId: job.id,
      status: "failed",
      totalFiles: filteredFilesCount,
      successFiles: 0,
      failedFiles: filteredFilesCount,
      errors: [err.message],
      logs,
      duration,
    };
  } finally {
    // Luôn ngắt kết nối (trước đây rò kết nối SFTP/FTP khi lỗi giữa chừng)
    for (const [label, connector] of [["nguồn", sourceConnector], ["đích", destConnector]] as const) {
      if (!connector) continue;
      try {
        await connector.disconnect();
      } catch (err: any) {
        console.error(`⚠️ Lỗi ngắt kết nối ${label}:`, err.message);
      }
    }
    // Giữ cache trong 5 phút sau khi xong để người dùng mở xem, sau đó dọn dẹp
    if (run) {
      setTimeout(() => {
        activeRunsProgress.delete(run.id);
      }, 5 * 60 * 1000).unref();
    }
  }
}

const filesyncEngineService = {
  runJobSync,
  startJobSync,
  isJobRunning,
  getActiveRunProgress,
  getActiveRunProgressByJobId,
};

export default filesyncEngineService;
