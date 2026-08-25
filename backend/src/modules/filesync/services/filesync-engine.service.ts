import filesyncSourceRepository from '../repositories/filesync-source.repository';
import { createSourceConnector } from '../connectors';

export interface SyncResult {
  jobId: string;
  status: 'completed' | 'failed' | 'partial';
  totalFiles: number;
  successFiles: number;
  failedFiles: number;
  errors: string[];
  logs: string[];
  duration: number;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

async function runJobSync(job: any, userId: string): Promise<SyncResult> {
  const startTime = Date.now();
  const logs: string[] = [];
  const errors: string[] = [];
  let filteredFilesCount = 0;

  const addLog = (msg: string) => {
    logs.push(msg);
    console.log(msg);
  };

  addLog('═══════════════════════════════════════════════');
  addLog('🔄 [FileSync] BẮT ĐẦU ĐỒNG BỘ');
  addLog('═══════════════════════════════════════════════');

  try {
    // Bước 1: Lấy nguồn
    addLog('');
    addLog('📋 BƯỚC 1: Lấy thông tin nguồn');
    const source = await filesyncSourceRepository.findById(job.source_id, userId);
    if (!source) {
      addLog('  ❌ THẤT BẠI: Không tìm thấy nguồn');
      throw new Error('Không tìm thấy nguồn');
    }
    addLog(`  ✅ Nguồn: ${source.name} (${source.type})`);
    addLog(`  📁 Host: ${source.host || source.bucket}`);

    // Bước 2: Lấy đích
    addLog('');
    addLog('📋 BƯỚC 2: Lấy thông tin đích');
    const dest = await filesyncSourceRepository.findById(job.dest_id, userId);
    if (!dest) {
      addLog('  ❌ THẤT BẠI: Không tìm thấy đích');
      throw new Error('Không tìm thấy đích');
    }
    addLog(`  ✅ Đích: ${dest.name} (${dest.type})`);
    addLog(`  📁 Host: ${dest.host || dest.bucket}`);

    // Bước 3: Kết nối nguồn
    addLog('');
    addLog('🔌 BƯỚC 3: Kết nối nguồn');
    const sourceConnector = createSourceConnector(source as any);

    try {
      await sourceConnector.connect();
      addLog('  ✅ Đã kết nối nguồn');
    } catch (err: any) {
      addLog(`  ❌ THẤT BẠI: Không thể kết nối nguồn - ${err.message}`);
      throw new Error(`Không thể kết nối nguồn: ${err.message}`);
    }

    // Bước 4: Liệt kê file tại đường dẫn nguồn
    addLog('');
    addLog(`📂 BƯỚC 4: Liệt kê file tại: ${job.source_path || '/'}`);
    let files: any[] = [];
    try {
      files = await sourceConnector.listFiles(job.source_path || '/');
      addLog(`  ✅ Tìm thấy ${files.length} file/thư mục`);
      if (files.length === 0) {
        addLog(`  ⚠️ Không có file nào tại đường dẫn: ${job.source_path}`);
      } else {
        files.forEach((f: any) => {
          const size = f.size ? ` (${formatFileSize(f.size)})` : '';
          const type = f.isDirectory ? '[Thư mục]' : '[File]';
          addLog(`    ${type} ${f.name}${size}`);
        });
      }
    } catch (err: any) {
      addLog(`  ❌ THẤT BẠI: Không thể liệt kê file - ${err.message}`);
      addLog(`  ℹ️ Kiểm tra: Đường dẫn nguồn có tồn tại không?`);
      errors.push(`Lỗi liệt kê file: ${err.message}`);
    }

    // Bước 5: Lọc theo kiểu file
    addLog('');
    addLog(`🔍 BƯỚC 5: Lọc theo kiểu file: ${job.file_types.join(', ')}`);
    let filteredFiles = files;
    if (job.file_types && !job.file_types.includes('*')) {
      filteredFiles = files.filter((f: any) => {
        return job.file_types.some((pattern: string) => {
          if (pattern === '*') return true;
          if (pattern.startsWith('.')) {
            return f.name.toLowerCase().endsWith(pattern.toLowerCase());
          }
          return f.name.toLowerCase().includes(pattern.toLowerCase());
        });
      });
      addLog(`  ✅ Sau khi lọc: ${filteredFiles.length} file`);
    } else {
      addLog('  ✅ Không lọc (chấp nhận tất cả file)');
    }
    filteredFilesCount = filteredFiles.length;

    // Bước 6: Kết nối đích
    addLog('');
    addLog('🔌 BƯỚC 6: Kết nối đích');
    addLog(`  📁 Đường dẫn đích: ${job.dest_path}`);
    const destConnector = createSourceConnector(dest as any);

    try {
      await destConnector.connect();
      addLog('  ✅ Đã kết nối đích');

      // Kiểm tra thư mục đích có tồn tại không
      addLog('');
      addLog('📂 BƯỚC 6.5: Kiểm tra thư mục đích');
      try {
        const destFiles = await destConnector.listFiles(job.dest_path || '/');
        addLog(`  ✅ Thư mục đích tồn tại - Tìm thấy ${destFiles.length} file/thư mục`);
        destFiles.forEach((f: any) => {
          const size = f.size ? ` (${formatFileSize(f.size)})` : '';
          addLog(`    📄 ${f.name}${size}`);
        });
      } catch (err: any) {
        addLog(`  ❌ THẤT BẠI: Thư mục đích không tồn tại hoặc không thể truy cập`);
        addLog(`  ℹ️ Chi tiết: ${err.message}`);
        addLog(`  ℹ️ Đường dẫn: ${job.dest_path}`);
        throw new Error(`Thư mục đích không tồn tại: ${job.dest_path} - ${err.message}`);
      }
    } catch (err: any) {
      addLog(`  ❌ THẤT BẠI: Không thể kết nối đích - ${err.message}`);
      addLog(`  ℹ️ Kiểm tra: Endpoint, Access Key, Secret Key có đúng không?`);
      throw new Error(`Không thể kết nối đích: ${err.message}`);
    }

    // Bước 7: Sao chép file
    addLog('');
    addLog('📤 BƯỚC 7: Sao chép file đến đích');
    addLog(`  📁 Đường dẫn đích: ${job.dest_path}`);
    addLog(`  📄 Số file cần sao chép: ${filteredFilesCount}`);

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < filteredFiles.length; i++) {
      const file = filteredFiles[i];
      const fileIndex = i + 1;

      // Bỏ qua thư mục, chỉ copy file
      if (file.isDirectory) {
        addLog(`  ⏭️ [${fileIndex}/${filteredFiles.length}] Bỏ qua thư mục: ${file.name}`);
        continue;
      }

      addLog(`  📄 [${fileIndex}/${filteredFiles.length}] Đang sao chép: ${file.name}`);

      try {
        // Tải file từ nguồn
        const sourceConn = sourceConnector as any;
        let fileBuffer: Buffer;

        if (source.type === 's3' || source.type === 'ftp') {
          // S3/FTP có downloadToBuffer
          fileBuffer = await sourceConn.downloadToBuffer(file.path || file.name);
        } else {
          // SFTP dùng downloadFile rồi convert sang Buffer
          const stream = await sourceConn.downloadFile(file.path || file.name);
          const chunks: Buffer[] = [];
          for await (const chunk of stream) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          fileBuffer = Buffer.concat(chunks);
        }

        addLog(`    ✅ Đã tải từ nguồn: ${formatFileSize(fileBuffer.length)}`);

        // Tải lên đích
        const destPath = job.dest_path
          ? `${job.dest_path.replace(/\/$/, '')}/${file.name}`
          : file.name;
        const destConn = destConnector as any;
        await destConn.uploadFile(destPath, fileBuffer);
        addLog(`    ✅ Đã tải lên đích: ${destPath}`);

        successCount++;
        addLog(`  ✅ [${fileIndex}/${filteredFiles.length}] Thành công: ${file.name}`);
      } catch (err: any) {
        failCount++;
        addLog(`  ❌ [${fileIndex}/${filteredFiles.length}] Thất bại: ${file.name} - ${err.message}`);
        errors.push(`Lỗi sao chép ${file.name}: ${err.message}`);
      }
    }

    // Bước 8: Ngắt kết nối nguồn và đích
    addLog('');
    addLog('🔌 BƯỚC 8: Ngắt kết nối');
    try {
      await sourceConnector.disconnect();
      addLog('  ✅ Đã ngắt kết nối nguồn');
    } catch (err: any) {
      addLog(`  ⚠️ Cảnh báo: Lỗi ngắt kết nối nguồn - ${err.message}`);
    }
    try {
      await destConnector.disconnect();
      addLog('  ✅ Đã ngắt kết nối đích');
    } catch (err: any) {
      addLog(`  ⚠️ Cảnh báo: Lỗi ngắt kết nối đích - ${err.message}`);
    }

    const duration = Date.now() - startTime;
    addLog('');
    addLog('═══════════════════════════════════════════════');
    addLog('✅ [FileSync] ĐỒNG BỘ HOÀN THÀNH');
    addLog(`  Thời gian: ${duration}ms`);
    addLog(`  Tổng file: ${filteredFilesCount}`);
    addLog(`  Thành công: ${successCount}`);
    addLog(`  Thất bại: ${failCount}`);
    addLog('═══════════════════════════════════════════════');

    return {
      jobId: job.id,
      status: failCount > 0 ? (successCount > 0 ? 'partial' : 'failed') : 'completed',
      totalFiles: filteredFilesCount,
      successFiles: successCount,
      failedFiles: failCount,
      errors,
      logs,
      duration,
    };

  } catch (err: any) {
    const duration = Date.now() - startTime;
    addLog('');
    addLog('═══════════════════════════════════════════════');
    addLog('❌ [FileSync] ĐỒNG BỘ THẤT BẠI');
    addLog(`  Lỗi: ${err.message}`);
    addLog(`  Thời gian: ${duration}ms`);
    addLog('═══════════════════════════════════════════════');

    return {
      jobId: job.id,
      status: 'failed',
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
