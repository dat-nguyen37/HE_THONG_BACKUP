/**
 * FileSync Module
 * Barrel export cho tất cả components
 */

// Types
export * from "./types";

// Repositories
export { default as filesyncSourceRepository } from "./repositories/filesync-source.repository";
export { default as filesyncJobRepository } from "./repositories/filesync-job.repository";

// Services
export { default as filesyncSourceService } from "./services/filesync-source.service";
export { default as filesyncJobService } from "./services/filesync-job.service";
export { default as filesyncEngineService } from "./services/filesync-engine.service";

// Controllers
export { default as filesyncSourceController } from "./controllers/filesync-source.controller";
export { default as filesyncJobController } from "./controllers/filesync-job.controller";

// Routes
export { createFileSyncSourceRoutes } from "./routes/filesync-source.routes";
export { createFileSyncRunRoutes } from "./routes/filesync-run.routes";
export { createFileSyncJobRoutes } from "./routes/filesync-job.routes";
export { createFileSyncGoogleRoutes } from "./routes/filesync-google.routes";

// Validators
export * from "./validators/filesync.validator";

// Connectors
export {
  createConnector,
  createSourceConnector,
  SftpConnector,
  FtpConnector,
  S3Connector,
  GDriveConnector,
} from "./connectors";
export type { ConnectorType, Connector, ConnectorConfig } from "./connectors";
