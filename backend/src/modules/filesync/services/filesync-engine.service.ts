import filesyncSourceRepository from "../repositories/filesync-source.repository";
import filesyncRunRepository from "../repositories/filesync-run.repository";
import { Transform } from "stream";
import { pipeline } from "stream/promises";
import { createSourceConnector } from "../connectors";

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
  if (destType === "s3" || d === "/" || created.has(d)) return;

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

/**
 * Chép 1 file từ nguồn sang đích bằng stream (RAM không phụ thuộc kích thước file).
 * - SFTP/FTP: ghi vào "<tên>.part", kiểm tra kích thước rồi mới đổi tên → đích không bao giờ
 *   có file dở dang mang tên thật; lỗi giữa chừng → xoá .part, file cũ ở đích giữ nguyên.
 * - S3: multipart upload (object chỉ xuất hiện khi mọi phần upload thành công).
 * Trả về số byte đã chép.
 */
export async function streamCopyFile(
  sourceConnector: any,
  destConnector: any,
  destType: string,
  sourcePath: string,
  destPath: string,
  expectedSize?: number,
): Promise<number> {
  const useTempFile = destType !== "s3";
  const targetPath = useTempFile ? `${destPath}.part` : destPath;
  const knownSize = expectedSize && expectedSize > 0 ? expectedSize : undefined;

  const { stream, done } = await sourceConnector.openReadStream(sourcePath);

  let bytes = 0;
  const counter = new Transform({
    transform(chunk, _enc, cb) {
      bytes += chunk.length;
      cb(null, chunk);
    },
  });

  // Lỗi đọc nguồn → huỷ counter → phía upload cũng reject
  const piped = pipeline(stream, counter);
  const uploaded = destConnector.uploadFile(targetPath, counter, knownSize);

  try {
    await Promise.all([piped, uploaded, done]);

    if (knownSize !== undefined && bytes !== knownSize) {
      throw new Error(`Kích thước không khớp: nguồn ${knownSize} bytes, đã chép ${bytes} bytes`);
    }

    if (useTempFile) {
      const written = await destConnector.getSize(targetPath);
      if (written !== null && written !== bytes) {
        throw new Error(`Kích thước ở đích không khớp: ${written}/${bytes} bytes`);
      }
      await destConnector.rename(targetPath, destPath);
    }
    return bytes;
  } catch (err) {
    stream.destroy();
    counter.destroy();
    // Chờ các thao tác đang dở kết thúc (FTP chỉ chạy 1 lệnh/kết nối) trước khi dọn
    await Promise.allSettled([piped, uploaded, done]);
    if (useTempFile) {
      await destConnector.deleteFile(targetPath).catch(() => {});
    }
    throw err;
  }
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

async function runJobSync(job: any, userId: string): Promise<SyncResult> {
  const startTime = Date.now();
  const logs: string[] = [];
  const errors: string[] = [];
  const fileRecords: any[] = [];
  let filteredFilesCount = 0;
  let run: any = null;
  let sourceConnector: any = null;
  let destConnector: any = null;
  // Dữ liệu cũ có thể thiếu file_types → coi như lấy tất cả
  const fileTypes: string[] =
    Array.isArray(job.file_types) && job.file_types.length > 0 ? job.file_types : ["*"];

  const addLog = (msg: string) => {
    logs.push(msg);
    console.log(msg);
  };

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
  } catch (err: any) {
    console.error("❌ Không thể tạo bản ghi lịch sử FileSyncRun:", err);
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
    let filteredFiles = files;
    if (!fileTypes.includes("*")) {
      filteredFiles = files.filter((f: any) => {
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

    // Bước 7: Sao chép file
    addLog("");
    addLog("📤 BƯỚC 7: Sao chép file đến đích");
    addLog(`  📁 Đường dẫn đích: ${job.dest_path}`);
    addLog(`  📄 Số file cần sao chép: ${filteredFilesCount}`);

    let successCount = 0;
    let failCount = 0;
    const syncedFiles: any[] = []; // Lưu file đã sync thành công
    const createdDirs = new Set<string>();
    const sourceRoot = job.source_path || "/";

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
          file.size,
        );
        addLog(`    ✅ Đã chép ${formatFileSize(copiedBytes)} → ${destPath}`);

        successCount++;
        syncedFiles.push(file); // Lưu file đã sync thành công
        addLog(
          `  ✅ [${fileIndex}/${filteredFiles.length}] Thành công: ${file.name}`,
        );

        if (run) {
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
        }
      } catch (err: any) {
        failCount++;
        addLog(
          `  ❌ [${fileIndex}/${filteredFiles.length}] Thất bại: ${file.name} - ${err.message}`,
        );
        errors.push(`Lỗi sao chép ${file.name}: ${err.message}`);

        if (run) {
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
        if (fileRecords.length > 0) {
          await filesyncRunRepository.saveFiles(fileRecords);
        }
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
        if (fileRecords.length > 0) {
          await filesyncRunRepository.saveFiles(fileRecords);
        }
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
  }
}

const filesyncEngineService = {
  runJobSync,
};

export default filesyncEngineService;
