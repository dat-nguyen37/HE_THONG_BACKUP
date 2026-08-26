import filesyncSourceRepository from "../repositories/filesync-source.repository";
import filesyncRunRepository from "../repositories/filesync-run.repository";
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
    console.log("job", job);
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
    const sourceConnector = createSourceConnector(source as any);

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
    addLog(`🔍 BƯỚC 5: Lọc theo kiểu file: ${job.file_types.join(", ")}`);
    let filteredFiles = files;
    if (job.file_types && !job.file_types.includes("*")) {
      filteredFiles = files.filter((f: any) => {
        // Luôn giữ thư mục
        if (f.isDirectory) return true;
        return job.file_types.some((pattern: string) => {
          if (pattern === "*") return true;
          if (pattern.startsWith(".")) {
            return f.name.toLowerCase().endsWith(pattern.toLowerCase());
          }
          return f.name.toLowerCase().includes(pattern.toLowerCase());
        });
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
    const destConnector = createSourceConnector(dest as any);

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

      let destPath = job.dest_path
        ? `${job.dest_path.replace(/\/$/, "")}/${file.name}`
        : file.name;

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
            case "rename":
              const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
              const ext = file.name.substring(file.name.lastIndexOf("."));
              const baseName = file.name.substring(
                0,
                file.name.lastIndexOf("."),
              );
              destPath = job.dest_path
                ? `${job.dest_path.replace(/\/$/, "")}/${baseName}_${timestamp}${ext}`
                : `${baseName}_${timestamp}${ext}`;
              addLog(
                `    📝 Đổi tên: ${file.name} → ${baseName}_${timestamp}${ext}`,
              );
              break;
            case "overwrite":
            default:
              addLog(`    🔄 Ghi đè file cũ`);
              break;
          }
        }

        // Tải file từ nguồn
        const sourceConn = sourceConnector as any;
        let fileBuffer: Buffer;

        if (source.type === "s3" || source.type === "ftp") {
          fileBuffer = await sourceConn.downloadToBuffer(
            file.path || file.name,
          );
        } else {
          const stream = await sourceConn.downloadFile(file.path || file.name);
          const chunks: Buffer[] = [];
          for await (const chunk of stream) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          fileBuffer = Buffer.concat(chunks);
        }

        addLog(`    ✅ Đã tải từ nguồn: ${formatFileSize(fileBuffer.length)}`);

        // Tải lên đích
        await destConnector.uploadFile(destPath, fileBuffer);
        addLog(`    ✅ Đã tải lên đích: ${destPath}`);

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
            fileSize: fileBuffer.length || file.size || 0,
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

    // Bước 8: Ngắt kết nối nguồn và đích
    addLog("");
    addLog("🔌 BƯỚC 8: Ngắt kết nối");
    try {
      await sourceConnector.disconnect();
      addLog("  ✅ Đã ngắt kết nối nguồn");
    } catch (err: any) {
      addLog(`  ⚠️ Cảnh báo: Lỗi ngắt kết nối nguồn - ${err.message}`);
    }
    try {
      await destConnector.disconnect();
      addLog("  ✅ Đã ngắt kết nối đích");
    } catch (err: any) {
      addLog(`  ⚠️ Cảnh báo: Lỗi ngắt kết nối đích - ${err.message}`);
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

    return {
      jobId: job.id,
      status: "failed",
      totalFiles: filteredFilesCount,
      successFiles: 0,
      failedFiles: filteredFilesCount,
      errors: [err.message],
      logs,
      duration,
    };
  }
}

const filesyncEngineService = {
  runJobSync,
};

export default filesyncEngineService;
