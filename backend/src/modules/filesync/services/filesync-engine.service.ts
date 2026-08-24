import { Readable } from 'stream';
import filesyncSourceRepository from '../repositories/filesync-source.repository';
import filesyncDestinationRepository from '../repositories/filesync-destination.repository';
import filesyncRuleRepository from '../repositories/filesync-rule.repository';
import filesyncJobRepository from '../repositories/filesync-job.repository';
import filesyncJobFileRepository from '../repositories/filesync-job-file.repository';
import { createSourceConnector, createDestinationConnector, Connector } from '../connectors';
import { FileSyncSource, FileSyncDestination, FileSyncRule } from '../../../database/models';
import { ConflictStrategy } from '../types';

export interface SyncOptions {
  destinationId: string;
  sourceId?: string;         // Specific source, or all if not specified
  userId?: string;
  dryRun?: boolean;          // Just list files, don't transfer
  retryFailed?: boolean;     // Retry previously failed files
  maxRetries?: number;       // Max retry attempts (default: 3)
}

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

export interface FileInfo {
  name: string;
  path: string;
  size: number;
  modifiedAt: Date;
  sourceId: string;
}

/**
 * FileSync Engine Service
 * Core sync logic - pull files from sources to destinations
 */
const filesyncEngineService = {
  /**
   * Run sync for a destination
   */
  async runSync(options: SyncOptions): Promise<SyncResult> {
    const { destinationId, sourceId, userId, dryRun = false, retryFailed = false, maxRetries = 3 } = options;

    const startTime = Date.now();
    const errors: string[] = [];
    const logs: string[] = [];
    let totalFiles = 0;
    let successFiles = 0;
    let failedFiles = 0;

    // Helper to add log
    const addLog = (msg: string) => {
      logs.push(msg);
      console.log(msg);
    };

    addLog('═══════════════════════════════════════════════════════════════');
    addLog('🔄 [FileSync] START SYNC');
    addLog('═══════════════════════════════════════════════════════════════');

    // 1. Get destination
    addLog('');
    addLog('📋 STEP 1: Get Destination');
    const destination = await filesyncDestinationRepository.findById(destinationId, userId || '');
    if (!destination) {
      addLog('  ❌ FAIL: Destination not found');
      throw new Error('Destination not found');
    }
    addLog('  ✅ OK: Found destination: ' + destination.name);
    addLog('       Host: ' + `${destination.host}:${destination.port}`);
    addLog('       Base Path: ' + destination.basePath);
    addLog('       Conflict Strategy: ' + destination.conflictStrategy);

    // 2. Get active rules for this destination
    addLog('');
    addLog('📋 STEP 2: Get Rules');
    const rules = await filesyncRuleRepository.findActiveByDestination(destinationId);
    if (rules.length === 0) {
      addLog('  ⚠️ WARNING: No active rules configured');
      return {
        jobId: '',
        status: 'completed',
        totalFiles: 0,
        successFiles: 0,
        failedFiles: 0,
        errors: ['No active rules configured'],
        logs,
        duration: 0,
      };
    }
    addLog('  ✅ OK: Found ' + rules.length + ' active rules:');
    rules.forEach((r, i) => addLog(`       ${i + 1}. ${r.name} | Pattern: ${r.filePattern} | Source: ${r.sourceId || 'ALL'}`));

    // 3. Create job
    addLog('');
    addLog('📋 STEP 3: Create Job');
    const job = await filesyncJobRepository.create({
      destinationId,
      createdBy: userId,
    });
    addLog('  ✅ OK: Job created: ' + job.id);

    try {
      // 4. Get sources to sync from
      addLog('');
      addLog('📋 STEP 4: Get Sources');
      const sources = sourceId
        ? [await filesyncSourceRepository.findById(sourceId, userId || '')].filter(Boolean)
        : await filesyncSourceRepository.findAll(userId || '');

      if (sources.length === 0) {
        addLog('  ❌ FAIL: No sources found');
        throw new Error('No sources found');
      }
      addLog('  ✅ OK: Found ' + sources.length + ' source(s):');
      sources.forEach((s, i) => addLog(`       ${i + 1}. ${s.name} (${s.type}) | BasePath: ${s.basePath || '/'}`));

      // 5. Connect to destination
      addLog('');
      addLog('📋 STEP 5: Connect to Destination');
      const destConnector = createDestinationConnector(destination);

      try {
        await destConnector.connect();

        // 6. Process each source
        for (const source of sources) {
          if (!source) continue;

          try {
            addLog('');
            addLog('📋 STEP 6: Process Source - ' + source.name);
            const sourceConnector = createSourceConnector(source);
            await sourceConnector.connect();
            addLog('  ✅ OK: Connected to source');

            try {
              // 7. Get files from source matching rules
              addLog('');
              addLog('📋 STEP 7: List & Filter Files');
              const matchingFiles = await this.getMatchingFiles(sourceConnector, source, rules, job.id);
              addLog('  ✅ OK: Found ' + matchingFiles.length + ' matching file(s)');

              // 8. Filter already synced files (skip duplicates)
              const newFiles = await this.filterAlreadySynced(matchingFiles, destinationId);
              addLog('  ✅ OK: New files to sync: ' + newFiles.length);

              totalFiles += newFiles.length;

              // 9. Transfer files
              addLog('');
              addLog('📋 STEP 8: Transfer Files');
              if (!dryRun) {
                let fileIndex = 0;
                for (const file of newFiles) {
                  fileIndex++;
                  addLog(`  📄 [${fileIndex}/${newFiles.length}] Transferring: ${file.name}`);
                  try {
                    await this.transferFile(
                      sourceConnector,
                      destConnector,
                      file,
                      destination
                    );
                    successFiles++;
                    addLog(`  ✅ OK: ${file.name} transferred successfully`);

                    // Update job file record
                    await filesyncJobFileRepository.updateStatus(
                      file.jobFileId,
                      'completed'
                    );
                  } catch (err: any) {
                    failedFiles++;
                    errors.push(`Failed to transfer ${file.name}: ${err.message}`);
                    addLog(`  ❌ FAIL: ${file.name} - ${err.message}`);

                    // Update job file record
                    await filesyncJobFileRepository.updateStatus(
                      file.jobFileId,
                      'failed',
                      { errorMessage: err.message }
                    );
                  }
                }
              }
            } finally {
              await sourceConnector.disconnect();
            }
          } catch (err: any) {
            errors.push(`Error processing source ${source.name}: ${err.message}`);
          }
        }
      } finally {
        await destConnector.disconnect();
      }

      // 10. Retry failed files if enabled
      if (retryFailed && failedFiles > 0) {
        addLog('');
        addLog('📋 STEP 9: Retry Failed Files');
        const retryResult = await this.retryFailedFiles(job.id, maxRetries);
        successFiles += retryResult.successFiles;
        failedFiles -= retryResult.successFiles;
        addLog('  ✅ OK: Retry completed - Success: ' + retryResult.successFiles + ' | Failed: ' + retryResult.failedFiles);
      }

      // 11. Update job status
      const status = failedFiles === 0 ? 'completed' : successFiles === 0 ? 'failed' : 'partial';
      await filesyncJobRepository.updateStatus(job.id, status, {
        totalFiles,
        successFiles,
        failedFiles,
        logs,
      });

      // 12. Update destination last synced
      if (successFiles > 0) {
        await filesyncDestinationRepository.update(destinationId, userId || '', {
          lastSyncedAt: new Date(),
        });
      }

      // Final summary
      const duration = ((Date.now() - startTime) / 1000).toFixed(1);
      addLog('');
      addLog('═══════════════════════════════════════════════════════════════');
      addLog('✅ [FileSync] SYNC COMPLETED');
      addLog('═══════════════════════════════════════════════════════════════');
      addLog('  Status: ' + status.toUpperCase());
      addLog('  Total Files: ' + totalFiles);
      addLog('  Success: ' + successFiles);
      addLog('  Failed: ' + failedFiles);
      addLog('  Duration: ' + `${duration}s`);
      if (errors.length > 0) {
        addLog('  Errors:');
        errors.forEach(e => addLog('    - ' + e));
      }
      addLog('═══════════════════════════════════════════════════════════════');

      return {
        jobId: job.id,
        status,
        totalFiles,
        successFiles,
        failedFiles,
        errors,
        logs,
        duration: parseFloat(duration),
      };
    } catch (err: any) {
      addLog('');
      addLog('═══════════════════════════════════════════════════════════════');
      addLog('❌ [FileSync] SYNC FAILED');
      addLog('═══════════════════════════════════════════════════════════════');
      addLog('  Error: ' + err.message);
      addLog('═══════════════════════════════════════════════════════════════');

      // Update job as failed
      await filesyncJobRepository.updateStatus(job.id, 'failed', {
        totalFiles,
        successFiles,
        failedFiles,
        logs,
      });

      throw err;
    }
  },

  /**
   * Get files from source that match rules
   */
  async getMatchingFiles(
    connector: Connector,
    source: FileSyncSource,
    rules: FileSyncRule[],
    jobId: string
  ): Promise<(FileInfo & { jobFileId: string })[]> {
    const basePath = source.basePath || '/';
    const files: (FileInfo & { jobFileId: string })[] = [];

    console.log('📂 [FileSync] Listing files from basePath:', basePath);

    // List all files from source
    const sourceFiles = await connector.listFiles(basePath);
    console.log('📄 [FileSync] Total files found in source:', sourceFiles.length);
    sourceFiles.forEach(f => console.log('  -', f.name, '| Size:', f.size, '| Path:', f.path));

    // Filter by rules
    for (const rule of rules) {
      // Skip rule if it's for a specific source and doesn't match
      if (rule.sourceId && rule.sourceId !== source.id) {
        continue;
      }

      const pattern = rule.filePattern;
      const matchingFiles = sourceFiles.filter((file) => {
        if (file.isDirectory) {
          console.log('⏭️ [Skip] Directory:', file.name);
          return false;
        }
        return this.matchFilePattern(file.name, pattern);
      });
      console.log('✅ [Rule]', rule.name, '→ Matching files:', matchingFiles.length);

      for (const file of matchingFiles) {
        // Build destination path
        const destPath = this.buildDestPath(file, rule, source);

        // Create job file record
        const jobFile = await filesyncJobFileRepository.create({
          jobId: jobId,
          sourceId: source.id,
          fileName: file.name,
          fileSize: file.size,
          sourcePath: file.path,
          destPath: destPath,
        });

        files.push({
          ...file,
          sourceId: source.id,
          jobFileId: jobFile.id,
          destPath: destPath,  // ← Thêm dòng này
        });
      }
    }

    return files;
  },

  /**
   * Match file against pattern (simple glob-like matching)
   */
  matchFilePattern(fileName: string, pattern: string): boolean {
    // Convert glob pattern to regex
    const regexPattern = pattern
      .replace(/\./g, '\\.')      // Escape dots
      .replace(/\*/g, '.*')       // * -> .*
      .replace(/\?/g, '.');       // ? -> .

    const regex = new RegExp(`^${regexPattern}$`, 'i');
    const result = regex.test(fileName);
    console.log('🔍 [Match]', fileName, '~=', pattern, '→', result ? '✅' : '❌');
    return result;
  },

  /**
   * Build destination path based on rule
   */
  buildDestPath(
    file: { name: string; path: string },
    rule: FileSyncRule,
    source: FileSyncSource
  ): string {
    const now = new Date();
    const yyyy = now.getFullYear().toString();
    const mm = (now.getMonth() + 1).toString().padStart(2, '0');
    const dd = now.getDate().toString().padStart(2, '0');

    let subDir = rule.subDirectory || '';
    subDir = subDir.replace('{source_name}', source.name);
    subDir = subDir.replace('{yyyy}', yyyy);
    subDir = subDir.replace('{mm}', mm);
    subDir = subDir.replace('{dd}', dd);

    console.log('📝 [BuildPath] file.name:', file.name, '| subDir:', subDir);

    if (subDir) {
      return `${subDir}/${file.name}`.replace(/\/+/g, '/');
    }

    return file.name;
  },

  /**
   * Filter out already synced files
   */
  async filterAlreadySynced(
    files: FileInfo[],
    destinationId: string
  ): Promise<FileInfo[]> {
    // For now, we'll sync all files
    // In the future, we can track synced files in a separate table
    return files;
  },

  /**
   * Transfer file from source to destination
   */
  async transferFile(
    sourceConnector: Connector,
    destConnector: Connector,
    file: FileInfo & { jobFileId: string; destPath: string },
    destination: FileSyncDestination
  ): Promise<void> {
    console.log('🔄 [Transfer] Starting transfer:', file.name, '| Path:', file.path, '| DestPath:', file.destPath);

    // Update status to transferring
    await filesyncJobFileRepository.updateStatus(file.jobFileId, 'transferring');

    // Build full destination path
    const basePath = destination.basePath || '/';
    // Normalize: remove trailing slashes from basePath, leading slashes from destPath
    const cleanBase = basePath.replace(/[/\\]+$/, '');
    const cleanDest = file.destPath.replace(/^[/\\]+/, '');
    // Join with forward slash (SFTP standard)
    const fullDestPath = `${cleanBase}/${cleanDest}`;
    console.log('📁 [Transfer] Full dest path:', fullDestPath);

    // Create directories recursively if not exists
    const lastSlash = fullDestPath.lastIndexOf('/');
    if (lastSlash > 0) {
      const parentDir = fullDestPath.substring(0, lastSlash);
      console.log('📁 [Transfer] Creating dirs:', parentDir);
      // Create each directory level
      const parts = parentDir.split('/').filter(p => p);
      let currentPath = parts[0] || '/'; // Root (C: on Windows)
      for (let i = 1; i < parts.length; i++) {
        currentPath = `${currentPath}/${parts[i]}`;
        await destConnector.mkdir(currentPath).catch(err => {
          console.log('⚠️ [Transfer] mkdir skip:', currentPath, '-', err.message);
        });
      }
    }

    // Check if file exists at destination
    const exists = await destConnector.exists(fullDestPath);

    if (exists) {
      // Handle conflict based on strategy
      switch (destination.conflictStrategy) {
        case 'skip':
          return; // Skip this file
        case 'rename':
          // Add timestamp to filename
          const timestamp = Date.now();
          const ext = file.name.substring(file.name.lastIndexOf('.'));
          const baseName = file.name.substring(0, file.name.lastIndexOf('.'));
          file.destPath = `${file.destPath.substring(0, file.destPath.lastIndexOf('/') + 1)}${baseName}_${timestamp}${ext}`;
          break;
        case 'overwrite':
        default:
          // Continue with overwrite
          break;
      }
    }

    // Download from source
    const data = await sourceConnector.downloadToBuffer(file.path);

    // Upload to destination
    const finalDestPath = exists && destination.conflictStrategy === 'rename'
      ? `${basePath}/${file.destPath}`.replace(/\/+/g, '/')
      : fullDestPath;

    await destConnector.uploadFile(finalDestPath, Buffer.from(data));
  },

  /**
   * Preview sync (dry run)
   */
  async previewSync(options: SyncOptions): Promise<{
    totalFiles: number;
    files: Array<{ name: string; path: string; size: number; source: string }>;
  }> {
    const result = await this.runSync({ ...options, dryRun: true });
    return {
      totalFiles: result.totalFiles,
      files: [], // Would need to collect file info during dry run
    };
  },

  /**
   * Retry failed files
   */
  async retryFailedFiles(
    jobId: string,
    maxRetries: number = 3
  ): Promise<{ successFiles: number; failedFiles: number }> {
    const failedFiles = await filesyncJobFileRepository.findFailedForRetry(jobId, maxRetries);

    let successFiles = 0;
    let failedFilesCount = 0;

    for (const file of failedFiles) {
      try {
        // Get source and destination
        const source = await filesyncSourceRepository.findById(file.sourceId, '');
        if (!source) continue;

        const job = await filesyncJobRepository.findById(jobId);
        if (!job) continue;

        const destination = await filesyncDestinationRepository.findById(job.destinationId, '');
        if (!destination) continue;

        // Create connectors
        const sourceConnector = createSourceConnector(source);
        const destConnector = createDestinationConnector(destination);

        await sourceConnector.connect();
        await destConnector.connect();

        try {
          // Download and upload
          const data = await sourceConnector.downloadToBuffer(file.sourcePath);
          const basePath = destination.basePath || '/';
          const fullDestPath = `${basePath}/${file.destPath}`.replace(/\/+/g, '/');

          await destConnector.uploadFile(fullDestPath, Buffer.from(data));

          // Update status
          await filesyncJobFileRepository.updateStatus(file.id, 'completed');
          successFiles++;
        } finally {
          await sourceConnector.disconnect();
          await destConnector.disconnect();
        }
      } catch (err: any) {
        failedFilesCount++;
        await filesyncJobFileRepository.updateStatus(file.id, 'failed', {
          errorMessage: err.message,
        });
      }
    }

    return { successFiles, failedFiles: failedFilesCount };
  },
};

export default filesyncEngineService;
