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
  concurrency: number = 1,
  shouldAbort?: () => boolean,
): Promise<any[]> {
  const results: any[] = [];
  const workerLimit = Math.max(1, concurrency);
  let currentDirs: string[] = [path];
  let isRoot = true;

  while (currentDirs.length > 0 && !shouldAbort?.()) {
    const dirsBatch = currentDirs;
    const nextDirs: string[] = [];
    let cursor = 0;
    const workerCount = Math.min(workerLimit, dirsBatch.length);

    await Promise.all(
      Array.from({ length: workerCount }, async () => {
        while (!shouldAbort?.()) {
          const idx = cursor++;
          if (idx >= dirsBatch.length) break;
          const dirPath = dirsBatch[idx];

          let items: any[];
          if (isRoot) {
            items = await connector.listFiles(dirPath);
          } else {
            try {
              items = await connector.listFiles(dirPath);
            } catch (err: any) {
              addLog(`    ⚠️ Không thể đọc thư mục: ${dirPath} - ${err.message}`);
              continue;
            }
          }

          for (const item of items) {
            const itemPath = dirPath === "/" ? `/${item.name}` : `${dirPath}/${item.name}`;

            if (item.isDirectory) {
              results.push({
                name: item.name,
                path: itemPath,
                size: 0,
                isDirectory: true,
                modifiedAt: item.modifiedAt,
              });
              nextDirs.push(itemPath);
            } else {
              results.push({
                name: item.name,
                path: itemPath,
                size: item.size || 0,
                isDirectory: false,
                modifiedAt: item.modifiedAt,
              });
            }
          }
        }
      }),
    );

    isRoot = false;
    currentDirs = nextDirs;
  }

  return results;
}

/** Chuẩn hoá đường dẫn: đổi "\" → "/", gộp "/" lặp, bỏ "/" thừa cuối (giữ "/" hoặc "C:/") */
export function normalizeSyncPath(p: string | null | undefined): string {
  let n = (p || "/").trim().replace(/\\/g, "/").replace(/\/+/g, "/");
  if (!n || n === "/") return "/";
  if (/^[a-zA-Z]:\/$/.test(n)) return n;
  if (/^[a-zA-Z]:$/.test(n)) return `${n}/`;
  return n.replace(/\/+$/, "") || "/";
}

/** Chuẩn hoá đường dẫn thư mục */
function normalizeDir(p: string | null | undefined): string {
  return normalizeSyncPath(p);
}

/** Đường dẫn file tương đối so với thư mục nguồn (giữ cấu trúc thư mục con) */
export function relativeToSource(filePath: string, sourceDir: string): string {
  const base = normalizeDir(sourceDir);
  const full = filePath.replace(/\\/g, "/");
  const rel =
    base === "/"
      ? full
      : base.endsWith("/") && full.startsWith(base)
        ? full.slice(base.length)
        : full.startsWith(base + "/")
          ? full.slice(base.length)
          : full;
  return rel.replace(/^\/+/, "");
}

export function joinRemote(dir: string | null | undefined, rel: string): string {
  const d = normalizeDir(dir);
  const cleanRel = rel.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!dir) return cleanRel;
  return d.endsWith("/") ? `${d}${cleanRel}` : `${d}/${cleanRel}`;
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

/** Tạo thư mục cha ở đích nếu cần (hỗ trợ Linux/Ubuntu, Windows SFTP/FTP, Google Drive, S3) */
async function ensureDestDir(
  connector: any,
  destType: string,
  dir: string,
  created: Set<string>,
  createObjectStoreFolder: boolean = false,
): Promise<void> {
  const d = normalizeDir(dir);
  if (d === "/" || created.has(d)) return;

  if (isObjectStore(destType)) {
    if (!createObjectStoreFolder) return;
    if (destType === "gdrive") {
      await connector.mkdir(d);
    } else if (destType === "s3") {
      const marker = d.replace(/^\/+/, "").replace(/\/+$/, "") + "/";
      if (marker !== "/" && !(await connector.exists(marker))) {
        await connector.mkdir(d);
      }
    }
    created.add(d);
    return;
  }

  // Không bao giờ mkdir vào gốc ổ đĩa Windows (C:/ hoặc C:)
  if (/^\/?[a-zA-Z]:\/?$/.test(d)) {
    created.add(d);
    return;
  }

  if (destType === "ftp") {
    await connector.mkdir(d); // ensureDir của basic-ftp tạo đệ quy
  } else {
    // SFTP mkdir không đệ quy → tạo từng cấp (xử lý đúng cả Windows E:/..., /E:/... lẫn Ubuntu /home/...)
    const parts = d.split("/").filter(Boolean);
    const hasLeadingSlash = d.startsWith("/");
    let startIdx = 0;
    let current = "";

    if (parts.length > 0 && /^[a-zA-Z]:$/.test(parts[0])) {
      current = hasLeadingSlash ? `/${parts[0]}` : parts[0];
      startIdx = 1;
    }

    for (let i = startIdx; i < parts.length; i++) {
      const part = parts[i];
      if (i === 0) {
        current = hasLeadingSlash ? `/${part}` : part;
      } else {
        current = `${current}/${part}`;
      }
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

/** Ngưỡng dung lượng dùng file tạm .part/.part.json (5 MB): file nhỏ ghi thẳng tên thật để tăng tốc hàng trăm nghìn file */
const LARGE_FILE_PART_THRESHOLD = 5 * 1024 * 1024;
/** Số file xử lý song song mặc định khi giao thức hỗ trợ đa luồng (SFTP/S3/GDrive) */
const DEFAULT_PARALLEL_WORKERS = 5;
/** Timeout mở stream đọc từ nguồn */
const STREAM_OPEN_TIMEOUT_MS = 45_000;
/** Timeout nếu stream truyền file không có byte nào di chuyển / không đóng xong */
const STREAM_INACTIVITY_TIMEOUT_MS = 90_000;

/**
 * Chép 1 file từ nguồn sang đích bằng stream (RAM không phụ thuộc kích thước file).
 * - SFTP/FTP (>= 5 MB hoặc chưa rõ kích thước): ghi vào "<tên>.part", kiểm tra kích thước rồi mới
 *   đổi tên → đích không bao giờ có file dở dang mang tên thật và hỗ trợ nối tiếp .part + .part.json.
 * - SFTP/FTP (< 5 MB đã biết kích thước): stream thẳng vào tên thật và kiểm tra đủ byte để bỏ qua
 *   overhead .part / .part.json / rename khi đồng bộ số lượng lớn file nhỏ.
 * - Đứt mạng giữa chừng: kết nối lại và CHÉP TIẾP từ byte đang dở (tối đa maxAttempts lần).
 * - S3/GDrive: upload thẳng tên thật (object store tự xử lý toàn vẹn).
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
  const hasKnownSize =
    typeof options.expectedSize === "number" &&
    Number.isFinite(options.expectedSize) &&
    options.expectedSize >= 0;
  let knownSize = hasKnownSize ? options.expectedSize! : undefined;
  let useTempFile =
    !isObjectStore(destType) &&
    (knownSize === undefined || knownSize >= LARGE_FILE_PART_THRESHOLD);
  let targetPath = useTempFile ? `${destPath}.part` : destPath;
  const infoPath = `${destPath}.part.json`;
  let canResume = useTempFile && knownSize !== undefined && knownSize > 0;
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
      const { stream, done } = await withTimeout<{ stream: any; done: Promise<void> }>(
        sourceConnector.openReadStream(sourcePath, offset),
        STREAM_OPEN_TIMEOUT_MS,
      );
      let bytes = 0;
      let lastProgressReportTime = 0;
      if (options.onProgress) {
        options.onProgress(offset, knownSize || 0);
      }

      let inactivityTimer: NodeJS.Timeout | null = null;
      let rejectInactivity: ((err: Error) => void) | null = null;
      const resetInactivity = () => {
        if (inactivityTimer) clearTimeout(inactivityTimer);
        inactivityTimer = setTimeout(() => {
          rejectInactivity?.(
            new Error(
              `Truyền file bị treo (quá ${STREAM_INACTIVITY_TIMEOUT_MS / 1000}s không có dữ liệu hoặc chưa đóng kết nối)`,
            ),
          );
        }, STREAM_INACTIVITY_TIMEOUT_MS);
      };
      const inactivityPromise = new Promise<never>((_, reject) => {
        rejectInactivity = reject;
      });
      resetInactivity();

      const counter = new Transform({
        transform(chunk, _enc, cb) {
          bytes += chunk.length;
          resetInactivity();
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
        await Promise.race([Promise.all([piped, uploaded, done]), inactivityPromise]);
      } catch (err) {
        stream.destroy();
        counter.destroy();
        // Chờ tối đa 5s để thao tác dở kết thúc (tránh treo vĩnh viễn nếu promise upload/done không settle)
        await Promise.race([
          Promise.allSettled([piped, uploaded, done]),
          new Promise((r) => setTimeout(r, 5000)),
        ]);
        throw err;
      } finally {
        if (inactivityTimer) clearTimeout(inactivityTimer);
      }

      // 3. Kiểm tra đủ byte rồi mới đổi tên thành tên thật
      const total = offset + bytes;
      if (knownSize !== undefined && total !== knownSize) {
        // File nguồn có thể vừa được cập nhật / ký bổ sung giữa lúc Bước 4 quét và Bước 7 đọc stream
        const latestSourceSize =
          typeof sourceConnector.getSize === "function"
            ? await sourceConnector.getSize(sourcePath).catch(() => null)
            : null;

        if (latestSourceSize !== null && total === latestSourceSize) {
          log(
            `    ℹ️ Nguồn vừa cập nhật (${knownSize} → ${latestSourceSize} bytes); đã chép đủ bản mới nhất`,
          );
          knownSize = latestSourceSize;
        } else if (latestSourceSize !== null && latestSourceSize !== knownSize) {
          log(
            `    ⚠️ Nguồn đang thay đổi kích thước (${knownSize} → ${latestSourceSize} bytes, đã đọc ${total}) — sẽ thử lại từ đầu`,
          );
          await cleanupPart();
          knownSize = latestSourceSize;
          useTempFile =
            !isObjectStore(destType) &&
            (knownSize === undefined || knownSize >= LARGE_FILE_PART_THRESHOLD);
          targetPath = useTempFile ? `${destPath}.part` : destPath;
          canResume = useTempFile && knownSize !== undefined && knownSize > 0;
          partInfo.size = knownSize ?? -1;
          throw new Error(
            `File nguồn vừa thay đổi khi đang chép (nguồn ${latestSourceSize} bytes, đã chép ${total} bytes)`,
          );
        } else {
          throw new NonRetryableCopyError(
            `Kích thước không khớp: nguồn ${knownSize} bytes, đã chép ${total} bytes`,
          );
        }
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

// Giới hạn dung lượng giữ trong RAM / DB để không tràn V8 Heap khi đồng bộ hàng trăm nghìn file
const MAX_HEAD_LOGS = 40;
const MAX_TAIL_LOGS = 1000;
const MAX_ERRORS = 300;
const MAX_RECENT_FILES = 200;
const DB_FILE_BATCH_SIZE = 50;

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
  completedAt: string | null;
  duration: number;
  totalFiles: number;
  successFiles: number;
  failedFiles: number;
  totalBytes: number;
  completedBytes: number;
  currentFile: ActiveFileProgress | null;
  /** Danh sách các file đang được nhiều worker sao chép đồng thời */
  activeFiles?: ActiveFileProgress[];
  /** Giữ tối đa MAX_RECENT_FILES file xử lý gần nhất để không giữ toàn bộ danh sách file lớn trong RAM */
  recentFiles: ActiveFileProgress[];
  logs: string[];
  errors: string[];
  version: number;
  /** Lazy snapshot getter để tránh rebuild mảng log trên từng dòng log */
  getLogs?: () => string[];
  getErrors?: () => string[];
}

// In-Memory cache lưu tiến trình thời gian thực của các job đang chạy
const activeRunsProgress = new Map<string, ActiveRunProgress>();

function getActiveRunProgress(runId: string): ActiveRunProgress | null {
  return activeRunsProgress.get(runId) || null;
}

function getActiveRunProgressByJobId(jobId: string): ActiveRunProgress | null {
  for (const prog of activeRunsProgress.values()) {
    if (prog.jobId === jobId && prog.status === "running") return prog;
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

  // Giữ khoá ngay trước khi tạo bản ghi DB để không bao giờ tồn tại run "running" mà runningJobs chưa ghi nhận
  runningJobs.add(job.id);

  const initialLogs = [
    "═══════════════════════════════════════════════",
    "🔄 [FileSync] BẮT ĐẦU ĐỒNG BỘ",
    "═══════════════════════════════════════════════",
  ];

  let run: any;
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
      logs: JSON.stringify(initialLogs),
    });
  } catch (err) {
    runningJobs.delete(job.id);
    throw err;
  }

  activeRunsProgress.set(run.id, {
    runId: run.id,
    jobId: job.id,
    jobName: job.name,
    status: "running",
    startedAt: new Date().toISOString(),
    completedAt: null,
    duration: 0,
    totalFiles: 0,
    successFiles: 0,
    failedFiles: 0,
    totalBytes: 0,
    completedBytes: 0,
    currentFile: null,
    activeFiles: [],
    recentFiles: [],
    logs: initialLogs,
    errors: [],
    version: 1,
  });

  // Chạy ngầm trong background
  void (async () => {
    try {
      await runJobSyncUnlocked(job, userId, run);
    } catch (err: any) {
      console.error(`Lỗi background sync job ${job.id}:`, err);
      await filesyncRunRepository
        .update(run.id, { status: "failed", completedAt: new Date(), errors: JSON.stringify([err.message]) })
        .catch(() => {});
      await filesyncJobRepository
        .update(job.id, userId, {
          lastRunAt: new Date(),
          lastStatus: "failed",
          lastLogs: [err.message],
        })
        .catch(() => {});
      const prog = activeRunsProgress.get(run.id);
      if (prog && prog.status === "running") {
        prog.status = "failed";
        prog.completedAt = new Date().toISOString();
        prog.errors = [err.message];
        prog.version++;
      }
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
  const headLogs: string[] = [];
  const tailLogs: string[] = [];
  let omittedLogCount = 0;
  let logsDirty = false;
  let cachedLogs: string[] = [];

  const errors: string[] = [];
  let omittedErrorCount = 0;
  let errorsDirty = false;
  let cachedErrors: string[] = [];

  let pendingFileRecords: any[] = [];
  let filteredFilesCount = 0;
  let totalBytesCount = 0;
  let successCount = 0;
  let failCount = 0;
  let run: any = preCreatedRun || null;
  let sourceConnector: any = null;
  let destConnector: any = null;
  // Dữ liệu cũ có thể thiếu file_types → coi như lấy tất cả
  const fileTypes: string[] =
    Array.isArray(job.file_types) && job.file_types.length > 0 ? job.file_types : ["*"];

  const getLogsSnapshot = (): string[] => {
    if (!logsDirty) return cachedLogs;
    if (omittedLogCount === 0) {
      cachedLogs = [...headLogs, ...tailLogs];
    } else {
      cachedLogs = [
        ...headLogs,
        `... [Đã ẩn ${omittedLogCount} dòng nhật ký cũ hơn để tối ưu bộ nhớ] ...`,
        ...tailLogs,
      ];
    }
    logsDirty = false;
    return cachedLogs;
  };

  const getErrorsSnapshot = (): string[] => {
    if (!errorsDirty) return cachedErrors;
    cachedErrors =
      omittedErrorCount === 0
        ? [...errors]
        : [...errors, `... [Đã ẩn ${omittedErrorCount} lỗi trước đó để tối ưu bộ nhớ]`];
    errorsDirty = false;
    return cachedErrors;
  };

  let flushChain: Promise<void> = Promise.resolve();
  const flushFileRecords = async (force = false) => {
    if (pendingFileRecords.length > 0 && (force || pendingFileRecords.length >= DB_FILE_BATCH_SIZE)) {
      const batch = pendingFileRecords;
      pendingFileRecords = [];
      flushChain = flushChain.then(async () => {
        try {
          await filesyncRunRepository.saveFiles(batch);
        } catch (err) {
          console.error("Lỗi lưu batch FileSyncRunFile:", err);
        }
      });
    }
    if (force) {
      await flushChain;
    }
  };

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
        logs: JSON.stringify(getLogsSnapshot()),
        errors: JSON.stringify(getErrorsSnapshot()),
      });
    } catch (saveErr) {
      console.error("Lỗi cập nhật tiến trình vào DB:", saveErr);
    }
  };

  const addError = (msg: string) => {
    if (errors.length < MAX_ERRORS) {
      errors.push(msg);
    } else {
      errors.shift();
      errors.push(msg);
      omittedErrorCount++;
    }
    errorsDirty = true;
    const prog = run ? activeRunsProgress.get(run.id) : undefined;
    if (prog) {
      prog.version++;
    }
  };

  const addLog = (msg: string) => {
    if (headLogs.length < MAX_HEAD_LOGS) {
      headLogs.push(msg);
    } else {
      tailLogs.push(msg);
      if (tailLogs.length >= MAX_TAIL_LOGS + 100) {
        tailLogs.splice(0, 100);
        omittedLogCount += 100;
      }
    }
    logsDirty = true;
    console.log(msg);
    const prog = run ? activeRunsProgress.get(run.id) : undefined;
    if (prog) {
      prog.version++;
    }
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
        logs: JSON.stringify([]),
      });
      console.log("✅ Đã khởi tạo FileSyncRun:", run?.id);
    } catch (err: any) {
      console.error("❌ Không thể tạo bản ghi lịch sử FileSyncRun:", err);
    }
  }

  if (run) {
    const existing = activeRunsProgress.get(run.id);
    activeRunsProgress.set(run.id, {
      runId: run.id,
      jobId: job.id,
      jobName: job.name,
      status: "running",
      startedAt: existing?.startedAt || new Date(startTime).toISOString(),
      completedAt: null,
      duration: 0,
      totalFiles: 0,
      successFiles: 0,
      failedFiles: 0,
      totalBytes: 0,
      completedBytes: 0,
      currentFile: null,
      activeFiles: [],
      recentFiles: [],
      logs: [],
      errors: [],
      version: (existing?.version || 0) + 1,
      getLogs: getLogsSnapshot,
      getErrors: getErrorsSnapshot,
    });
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

    const createdDirs = new Set<string>();
    const createDestDirIfMissing = Boolean(job.create_dest_dir || job.createDestDir);
    const conflictStrategy = job.conflict_strategy || "overwrite";
    const needsDestIndex = conflictStrategy === "overwrite_changed" || conflictStrategy === "skip";

    sourceConnector = createSourceConnector(source as any);
    destConnector = createSourceConnector(dest as any);

    const runSourceConnectAndScan = async (): Promise<any[]> => {
      addLog("");
      addLog("🔌 BƯỚC 3: Kết nối nguồn");
      try {
        await sourceConnector.connect();
        addLog("  ✅ Đã kết nối nguồn");
      } catch (err: any) {
        addLog(`  ❌ THẤT BẠI: Không thể kết nối nguồn - ${err.message}`);
        throw new Error(`Không thể kết nối nguồn: ${err.message}`);
      }

      addLog("");
      addLog(
        needsDestIndex
          ? `📂 BƯỚC 4: Liệt kê song song nguồn (${job.source_path || "/"}) & đích (${job.dest_path || "/"})`
          : `📂 BƯỚC 4: Liệt kê file tại: ${job.source_path || "/"}`,
      );
      const sourceListConcurrency = source.type === "ftp" ? 1 : DEFAULT_PARALLEL_WORKERS;
      try {
        const scanned = await listFilesRecursive(
          sourceConnector,
          job.source_path || "/",
          addLog,
          sourceListConcurrency,
          () => scanAborted,
        );
        addLog(`  ✅ Nguồn: Tìm thấy ${scanned.length} file (bao gồm thư mục con)`);
        return scanned;
      } catch (err: any) {
        addLog(`  ❌ THẤT BẠI: Không thể liệt kê file - ${err.message}`);
        addLog(`  ℹ️ Kiểm tra: Đường dẫn nguồn có tồn tại không?`);
        throw new Error(`Không thể liệt kê file: ${err.message}`);
      }
    };

    const runDestConnectAndIndex = async (
      logDest: (msg: string) => void,
      shouldIndex: boolean,
    ): Promise<Map<string, { size: number; mtimeMs: number }> | null> => {
      logDest("");
      logDest("🔌 BƯỚC 6: Kết nối đích");
      logDest(`  📁 Đường dẫn đích: ${job.dest_path}`);

      try {
        await destConnector.connect();
        logDest("  ✅ Đã kết nối đích");

        logDest("");
        logDest("📂 BƯỚC 6.5: Kiểm tra thư mục đích");
        const destCheckRoot = job.dest_path || "/";
        let destFiles: any[] = [];
        let destReady = false;
        let justCreatedRoot = false;

        try {
          destFiles = await destConnector.listFiles(destCheckRoot);
          destReady = true;
          if (createDestDirIfMissing && dest.type === "s3" && destCheckRoot !== "/") {
            const marker = destCheckRoot.replace(/^\/+/, "").replace(/\/+$/, "") + "/";
            if (marker !== "/" && !(await destConnector.exists(marker))) {
              await ensureDestDir(destConnector, dest.type, destCheckRoot, createdDirs, true);
              logDest(`  📁 Đã tạo thư mục đích trên S3: ${destCheckRoot}`);
            }
          }
        } catch (err: any) {
          if (createDestDirIfMissing && destCheckRoot !== "/") {
            logDest(`  📁 Thư mục đích chưa tồn tại — đang tự động tạo: ${destCheckRoot}`);
            try {
              await ensureDestDir(destConnector, dest.type, destCheckRoot, createdDirs, true);
              destFiles = await destConnector.listFiles(destCheckRoot);
              destReady = true;
              justCreatedRoot = true;
              logDest(`  ✅ Đã tạo thành công thư mục đích: ${destCheckRoot}`);
            } catch (mkdirErr: any) {
              logDest(`  ❌ THẤT BẠI: Không thể tự tạo thư mục đích - ${mkdirErr.message}`);
              logDest(`  ℹ️ Đường dẫn: ${job.dest_path}`);
              throw new Error(
                `Không thể tạo thư mục đích: ${job.dest_path} - ${mkdirErr.message}`,
              );
            }
          } else {
            logDest(
              `  ❌ THẤT BẠI: Thư mục đích không tồn tại hoặc không thể truy cập`,
            );
            logDest(`  ℹ️ Chi tiết: ${err.message}`);
            logDest(`  ℹ️ Đường dẫn: ${job.dest_path}`);
            throw new Error(
              `Thư mục đích không tồn tại: ${job.dest_path} - ${err.message}`,
            );
          }
        }

        if (destReady) {
          logDest(
            `  ✅ Thư mục đích sẵn sàng - Hiện có ${destFiles.length} file/thư mục`,
          );
          destFiles.slice(0, 15).forEach((f: any) => {
            const size = f.size ? ` (${formatFileSize(f.size)})` : "";
            logDest(`    📄 ${f.name}${size}`);
          });
          if (destFiles.length > 15) {
            logDest(`    ... và ${destFiles.length - 15} file/thư mục khác`);
          }
        }

        if (!shouldIndex) return null;

        logDest("");
        logDest(
          conflictStrategy === "overwrite_changed"
            ? "📊 BƯỚC 6.6: Quét danh mục ở đích để tìm file mới hoặc thay đổi"
            : "📊 BƯỚC 6.6: Quét danh mục ở đích để lọc file đã có",
        );

        if (justCreatedRoot && destFiles.length === 0) {
          logDest("  ✅ Thư mục đích mới tạo đang trống (0 file)");
          return new Map();
        }

        try {
          const destConcurrency = dest.type === "ftp" ? 1 : DEFAULT_PARALLEL_WORKERS;
          const destRawItems = await listFilesRecursive(
            destConnector,
            destCheckRoot,
            logDest,
            destConcurrency,
            () => scanAborted,
          );
          const indexMap = new Map<string, { size: number; mtimeMs: number }>();
          for (const df of destRawItems) {
            if (df.isDirectory) {
              createdDirs.add(normalizeDir(df.path));
              continue;
            }
            if (/\.part(\.json)?$/.test(df.name)) continue;
            const rel = relativeToSource(df.path || df.name, destCheckRoot);
            indexMap.set(rel, {
              size: Number(df.size) || 0,
              mtimeMs: df.modifiedAt ? new Date(df.modifiedAt).getTime() : 0,
            });
          }
          logDest(`  ✅ Đã lập chỉ mục ${indexMap.size} file ở đích`);
          return indexMap;
        } catch (indexErr: any) {
          logDest(
            `  ⚠️ Không thể lập chỉ mục nhanh ở đích (${indexErr.message}) — chuyển sang kiểm tra từng file`,
          );
          return null;
        }
      } catch (err: any) {
        logDest(`  ❌ THẤT BẠI: Không thể kết nối đích - ${err.message}`);
        logDest(`  ℹ️ Kiểm tra: Endpoint, Access Key, Secret Key có đúng không?`);
        throw new Error(`Không thể kết nối đích: ${err.message}`);
      }
    };

    let scanAborted = false;
    let files: any[] = [];
    let destIndex: Map<string, { size: number; mtimeMs: number }> | null = null;
    const destLogBuffer: string[] = [];

    if (needsDestIndex) {
      try {
        const [scannedFiles, builtIndex] = await Promise.all([
          runSourceConnectAndScan().catch((err) => {
            scanAborted = true;
            throw err;
          }),
          runDestConnectAndIndex((m) => destLogBuffer.push(m), true).catch((err) => {
            scanAborted = true;
            throw err;
          }),
        ]);
        files = scannedFiles;
        destIndex = builtIndex;
      } catch (err) {
        for (const line of destLogBuffer) addLog(line);
        throw err;
      }
    } else {
      files = await runSourceConnectAndScan();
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

    // Tính tổng dung lượng 1 lần và cập nhật metadata tiến trình (KHÔNG giữ toàn bộ danh sách file trong RAM)
    totalBytesCount = filteredFiles.reduce(
      (sum: number, f: any) => sum + (f.isDirectory ? 0 : Number(f.size) || 0),
      0,
    );

    if (run) {
      const prog = activeRunsProgress.get(run.id);
      if (prog) {
        prog.totalFiles = filteredFilesCount;
        prog.totalBytes = totalBytesCount;
        prog.version++;
      }
    }

    if (needsDestIndex) {
      for (const line of destLogBuffer) addLog(line);
    } else {
      await runDestConnectAndIndex(addLog, false);
    }

    let transferFiles = filteredFiles;
    let usedDestIndex = false;
    let skippedUnchangedCount = 0;

    if (destIndex) {
      const sourceRootForDiff = job.source_path || "/";
      const MTIME_TOLERANCE_MS = 2000;
      let newFileCount = 0;
      let changedFileCount = 0;

      transferFiles = filteredFiles.filter((f: any) => {
        if (f.isDirectory) return false;
        const rel = relativeToSource(f.path || f.name, sourceRootForDiff);
        const destEntry = destIndex!.get(rel);
        if (!destEntry) {
          newFileCount++;
          return true;
        }
        if (conflictStrategy === "skip") {
          skippedUnchangedCount++;
          return false;
        }
        const srcSize = Number(f.size) || 0;
        const srcMtimeMs = f.modifiedAt ? new Date(f.modifiedAt).getTime() : 0;
        const sizeChanged = srcSize !== destEntry.size;
        const mtimeNewer =
          srcMtimeMs > 0 &&
          destEntry.mtimeMs > 0 &&
          srcMtimeMs > destEntry.mtimeMs + MTIME_TOLERANCE_MS;
        if (sizeChanged || mtimeNewer) {
          changedFileCount++;
          return true;
        }
        skippedUnchangedCount++;
        return false;
      });

      usedDestIndex = true;
      filteredFilesCount = transferFiles.length;
      totalBytesCount = transferFiles.reduce(
        (sum: number, f: any) => sum + (Number(f.size) || 0),
        0,
      );

      if (run) {
        const prog = activeRunsProgress.get(run.id);
        if (prog) {
          prog.totalFiles = filteredFilesCount;
          prog.totalBytes = totalBytesCount;
          prog.version++;
        }
      }

      if (conflictStrategy === "overwrite_changed") {
        addLog(
          `  🔍 Kết quả đối chiếu: ${newFileCount} file mới, ${changedFileCount} file thay đổi (sẽ ghi đè), ${skippedUnchangedCount} file không đổi (bỏ qua)`,
        );
      } else {
        addLog(
          `  🔍 Kết quả đối chiếu: ${newFileCount} file mới cần chép, ${skippedUnchangedCount} file đã có (bỏ qua)`,
        );
      }
      // Giải phóng mảng quét nguồn lớn sau khi đã lọc xong danh sách cần truyền
      files = [];
      filteredFiles = [];
      destIndex.clear();
    } else {
      // Giải phóng mảng raw ban đầu khi không cần giữ thêm
      files = [];
    }

    // Bước 6.7: Dung lượng trống ở đích — file vượt phần còn trống bị đánh lỗi luôn, không chép dở rồi hỏng giữa chừng
    let destSpaceLeft = Infinity;
    const neededBytes = transferFiles.reduce((sum: number, f: any) => sum + (f.isDirectory ? 0 : f.size || 0), 0);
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
    const isFtpInvolved = source.type === "ftp" || dest.type === "ftp";
    const concurrency = Math.max(
      1,
      Math.min(isFtpInvolved ? 1 : DEFAULT_PARALLEL_WORKERS, Math.max(1, transferFiles.length)),
    );

    addLog("");
    addLog("📤 BƯỚC 7: Sao chép file đến đích");
    addLog(`  📁 Đường dẫn đích: ${job.dest_path}`);
    addLog(`  📄 Số file cần sao chép: ${filteredFilesCount}`);
    addLog(`  ⚡ Luồng xử lý song song: ${concurrency}`);

    const syncedFilePaths: string[] = []; // Chỉ lưu đường dẫn nếu bật delete_after_sync
    const sourceRoot = job.source_path || "/";
    const activeWorkerFiles = new Map<number, ActiveFileProgress>();

    const syncActiveFilesToProg = (prog: ActiveRunProgress) => {
      const list = Array.from(activeWorkerFiles.values());
      prog.activeFiles = list;
      prog.currentFile = list[0] || null;
    };

    const pushRecentFile = (prog: ActiveRunProgress | undefined, entry: ActiveFileProgress) => {
      if (!prog) return;
      if (prog.recentFiles.length >= MAX_RECENT_FILES) {
        prog.recentFiles.shift();
      }
      prog.recentFiles.push(entry);
    };

    // Tuần tự hoá việc tạo thư mục khi cache chưa có để nhiều worker không tạo trùng cùng 1 thư mục cha
    let dirCreateChain: Promise<void> = Promise.resolve();
    const ensureDestDirSafe = async (dir: string): Promise<void> => {
      if (isObjectStore(dest.type) || createdDirs.has(normalizeDir(dir))) return;
      const runCreate = dirCreateChain.then(() =>
        ensureDestDir(destConnector, dest.type, dir, createdDirs),
      );
      dirCreateChain = runCreate.catch(() => {});
      return runCreate;
    };

    // Đứt mạng giữa chừng → gộp thành 1 lần kết nối lại dùng chung cho mọi worker
    let reconnectPromise: Promise<void> | null = null;
    const reconnectBoth = async () => {
      if (reconnectPromise) return reconnectPromise;
      reconnectPromise = (async () => {
        for (const connector of [sourceConnector, destConnector]) {
          await connector.disconnect().catch(() => {});
          await connector.connect();
        }
      })().finally(() => {
        reconnectPromise = null;
      });
      return reconnectPromise;
    };

    let nextIndex = 0;
    const processFileAt = async (i: number, workerId: number) => {
      const file = transferFiles[i];
      const fileIndex = i + 1;
      const fileStartTime = Date.now();

      // Bỏ qua thư mục, chỉ copy file
      if (file.isDirectory) {
        addLog(
          `  📁 [${fileIndex}/${transferFiles.length}] Tạo thư mục đích: ${file.name}`,
        );
        return;
      }

      addLog("");
      addLog(
        `📄 [${fileIndex}/${transferFiles.length}] Đang sao chép: ${file.name}`,
      );

      // Giữ cấu trúc thư mục con: <source>/a/x.txt → <dest>/a/x.txt
      // (trước đây làm phẳng → a/x.txt và b/x.txt ghi đè nhau)
      const relPath = relativeToSource(file.path || file.name, sourceRoot);
      let destPath = joinRemote(job.dest_path, relPath);

      // Cập nhật trạng thái file đang chạy vào RAM theo O(1), không quét mảng files
      const fileSize = Number(file.size) || 0;
      const activeFile: ActiveFileProgress = {
        fileName: file.name,
        fileSize,
        transferredBytes: 0,
        status: "running",
      };
      activeWorkerFiles.set(workerId, activeFile);
      if (run) {
        const prog = activeRunsProgress.get(run.id);
        if (prog) {
          syncActiveFilesToProg(prog);
          prog.version++;
        }
      }

      try {
        // Bỏ kiểm tra stat/exists lẻ khi overwrite / overwrite_changed hoặc đã lọc qua chỉ mục đích
        if (conflictStrategy === "rename" || (!usedDestIndex && conflictStrategy === "skip")) {
          const destConn = destConnector as any;
          const exists = destConn.exists ? await destConn.exists(destPath) : false;
          if (exists) {
            addLog(`    ⚠️ File đã tồn tại ở đích`);
            if (conflictStrategy === "skip") {
              addLog(
                `  ⏭️ [${fileIndex}/${transferFiles.length}] Bỏ qua (file đã tồn tại): ${file.name}`,
              );
              activeWorkerFiles.delete(workerId);
              if (run) {
                const prog = activeRunsProgress.get(run.id);
                if (prog) {
                  activeFile.status = "completed";
                  activeFile.transferredBytes = fileSize;
                  syncActiveFilesToProg(prog);
                  prog.completedBytes += fileSize;
                  pushRecentFile(prog, activeFile);
                  prog.version++;
                }
              }
              return;
            }
            const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
            const newName = renameWithTimestamp(file.name, timestamp);
            const relDir = relPath.includes("/") ? relPath.slice(0, relPath.lastIndexOf("/") + 1) : "";
            destPath = joinRemote(job.dest_path, `${relDir}${newName}`);
            addLog(`    📝 Đổi tên: ${file.name} → ${newName}`);
          }
        }

        if (fileSize > destSpaceLeft) {
          throw new Error(
            `Đích không đủ dung lượng: cần ${formatFileSize(fileSize)}, còn ${formatFileSize(destSpaceLeft)}`,
          );
        }

        // Tạo thư mục con ở đích nếu cần
        const destDir = destPath.includes("/") ? destPath.slice(0, destPath.lastIndexOf("/")) : "";
        if (destDir) {
          await ensureDestDirSafe(destDir);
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
              activeFile.transferredBytes = transferred;
              if (run) {
                const prog = activeRunsProgress.get(run.id);
                if (prog) {
                  prog.version++;
                }
              }
            },
          },
        );
        addLog(`    ✅ Đã chép ${formatFileSize(copiedBytes)} → ${destPath}`);
        destSpaceLeft = Math.max(0, destSpaceLeft - (copiedBytes || fileSize));

        successCount++;
        if (job.delete_after_sync) {
          syncedFilePaths.push(file.path || file.name);
        }
        addLog(
          `  ✅ [${fileIndex}/${transferFiles.length}] Thành công: ${file.name}`,
        );

        activeWorkerFiles.delete(workerId);
        if (run) {
          const prog = activeRunsProgress.get(run.id);
          if (prog) {
            prog.successFiles = successCount;
            activeFile.transferredBytes = copiedBytes || fileSize;
            activeFile.status = "completed";
            prog.completedBytes += fileSize;
            syncActiveFilesToProg(prog);
            pushRecentFile(prog, activeFile);
            prog.version++;
          }

          pendingFileRecords.push({
            runId: run.id,
            jobId: job.id,
            sourceId: job.source_id || job.sourceId || null,
            fileName: file.name,
            fileSize: copiedBytes || fileSize,
            sourcePath: file.path || file.name,
            destPath: destPath,
            status: "completed",
            startedAt: new Date(fileStartTime),
            completedAt: new Date(),
          });
          await flushFileRecords(false);
        }
      } catch (err: any) {
        failCount++;
        addLog(
          `  ❌ [${fileIndex}/${transferFiles.length}] Thất bại: ${file.name} - ${err.message}`,
        );
        addError(`Lỗi sao chép ${file.name}: ${err.message}`);

        activeWorkerFiles.delete(workerId);
        if (run) {
          const prog = activeRunsProgress.get(run.id);
          if (prog) {
            prog.failedFiles = failCount;
            activeFile.status = "failed";
            activeFile.errorMessage = err.message;
            syncActiveFilesToProg(prog);
            pushRecentFile(prog, activeFile);
            prog.version++;
          }

          pendingFileRecords.push({
            runId: run.id,
            jobId: job.id,
            sourceId: job.source_id || job.sourceId || null,
            fileName: file.name,
            fileSize,
            sourcePath: file.path || file.name,
            destPath: destPath,
            status: "failed",
            errorMessage: err.message,
            startedAt: new Date(fileStartTime),
            completedAt: new Date(),
          });
          await flushFileRecords(false);
        }
      }
    };

    const workers = Array.from({ length: concurrency }, async (_, workerId) => {
      while (true) {
        const index = nextIndex++;
        if (index >= transferFiles.length) break;
        await processFileAt(index, workerId);
      }
    });
    await Promise.all(workers);

    await flushFileRecords(true);

    // Bước 7.5: Xóa file nguồn đã sync thành công (nếu được bật)
    if (job.delete_after_sync && syncedFilePaths.length > 0) {
      addLog("");
      addLog("🗑️ BƯỚC 7.5: Xóa file nguồn đã sync thành công");
      let deletedCount = 0;
      for (const filePath of syncedFilePaths) {
        try {
          const sourceConn = sourceConnector as any;
          await sourceConn.deleteFile(filePath);
          deletedCount++;
          addLog(`    ✅ Đã xóa: ${filePath}`);
        } catch (err: any) {
          addLog(`    ⚠️ Không thể xóa: ${filePath} - ${err.message}`);
        }
      }
      addLog(`  📊 Đã xóa ${deletedCount}/${syncedFilePaths.length} file từ nguồn`);
    }

    const duration = Date.now() - startTime;
    addLog("");
    addLog("═══════════════════════════════════════════════");
    addLog("✅ [FileSync] ĐỒNG BỘ HOÀN THÀNH");
    addLog(`  Thời gian: ${duration}ms`);
    addLog(`  Tổng file cần chép: ${filteredFilesCount}`);
    if (skippedUnchangedCount > 0) {
      addLog(`  Đã bỏ qua (không đổi): ${skippedUnchangedCount}`);
    }
    addLog(`  Thành công: ${successCount}`);
    addLog(`  Thất bại: ${failCount}`);
    addLog("═══════════════════════════════════════════════");

    const finalStatus =
      failCount > 0 ? (successCount > 0 ? "partial" : "failed") : "completed";
    const finalLogs = getLogsSnapshot();
    const finalErrors = getErrorsSnapshot();
    const completedAtDate = new Date();

    // Lưu DB run + job và nhả khoá runningJobs TRƯỚC khi đổi prog.status để SSE báo kết thúc
    // thì client refetch ngay lập tức vẫn nhận được is_running = false & status đã chốt.
    if (run) {
      try {
        await filesyncRunRepository.update(run.id, {
          status: finalStatus,
          completedAt: completedAtDate,
          totalFiles: filteredFilesCount,
          successFiles: successCount,
          failedFiles: failCount,
          duration,
          logs: JSON.stringify(finalLogs),
          errors: JSON.stringify(finalErrors),
        });
      } catch (saveErr: any) {
        console.error("Lỗi khi lưu kết quả FileSyncRun vào DB:", saveErr);
        await filesyncRunRepository
          .update(run.id, { status: finalStatus, completedAt: completedAtDate, duration })
          .catch(() => {});
      }
    }

    if (preCreatedRun) {
      await filesyncJobRepository
        .update(job.id, userId, {
          lastRunAt: completedAtDate,
          lastStatus: finalStatus,
          lastLogs: finalLogs,
        })
        .catch(() => {});
      runningJobs.delete(job.id);
    }

    if (run) {
      const prog = activeRunsProgress.get(run.id);
      if (prog) {
        prog.status = finalStatus;
        prog.completedAt = completedAtDate.toISOString();
        prog.duration = duration;
        prog.currentFile = null;
        prog.activeFiles = [];
        prog.logs = finalLogs;
        prog.errors = finalErrors;
        prog.version++;
      }
    }

    return {
      runId: run?.id,
      jobId: job.id,
      status: finalStatus,
      totalFiles: filteredFilesCount,
      successFiles: successCount,
      failedFiles: failCount,
      errors: finalErrors,
      logs: finalLogs,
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

    addError(err.message);
    await flushFileRecords(true);

    const finalLogs = getLogsSnapshot();
    const finalErrors = getErrorsSnapshot();
    const completedAtDate = new Date();
    const finalFailedFiles = failCount > 0 ? failCount : filteredFilesCount;

    // Chốt trạng thái run trong DB và nhả khoá TRƯỚC khi báo kết thúc qua SSE
    if (run) {
      try {
        await filesyncRunRepository.update(run.id, {
          status: "failed",
          completedAt: completedAtDate,
          totalFiles: filteredFilesCount,
          successFiles: successCount,
          failedFiles: finalFailedFiles,
          duration,
          logs: JSON.stringify(finalLogs),
          errors: JSON.stringify(finalErrors),
        });
      } catch (saveErr: any) {
        console.error("Lỗi khi lưu kết quả FileSyncRun vào DB:", saveErr);
        await filesyncRunRepository
          .update(run.id, { status: "failed", completedAt: completedAtDate, duration })
          .catch(() => {});
      }
    }

    if (preCreatedRun) {
      await filesyncJobRepository
        .update(job.id, userId, {
          lastRunAt: completedAtDate,
          lastStatus: "failed",
          lastLogs: finalLogs,
        })
        .catch(() => {});
      runningJobs.delete(job.id);
    }

    if (run) {
      const prog = activeRunsProgress.get(run.id);
      if (prog) {
        prog.status = "failed";
        prog.completedAt = completedAtDate.toISOString();
        prog.duration = duration;
        prog.currentFile = null;
        prog.activeFiles = [];
        prog.failedFiles = finalFailedFiles;
        prog.logs = finalLogs;
        prog.errors = finalErrors;
        prog.version++;
      }
    }

    return {
      runId: run?.id,
      jobId: job.id,
      status: "failed",
      totalFiles: filteredFilesCount,
      successFiles: successCount,
      failedFiles: finalFailedFiles,
      errors: finalErrors,
      logs: finalLogs,
      duration,
    };
  } finally {
    // Luôn ngắt kết nối có timeout để socket treo không cản cleanup
    for (const [label, connector] of [["nguồn", sourceConnector], ["đích", destConnector]] as const) {
      if (!connector) continue;
      try {
        await withTimeout(Promise.resolve(connector.disconnect()), 3000);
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
