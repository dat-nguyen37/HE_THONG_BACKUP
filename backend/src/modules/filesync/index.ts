/**
 * FileSync Module
 * Barrel export cho tất cả components
 */

// Types
export * from "./types";

// Repositories
export { default as filesyncSourceRepository } from "./repositories/filesync-source.repository";
export { default as filesyncDestinationRepository } from "./repositories/filesync-destination.repository";
export { default as filesyncRuleRepository } from "./repositories/filesync-rule.repository";
export { default as filesyncScheduleRepository } from "./repositories/filesync-schedule.repository";
export { default as filesyncJobRepository } from "./repositories/filesync-job.repository";
export { default as filesyncJobFileRepository } from "./repositories/filesync-job-file.repository";

// Services
export { default as filesyncSourceService } from "./services/filesync-source.service";
export { default as filesyncDestinationService } from "./services/filesync-destination.service";
export { default as filesyncScheduleService } from "./services/filesync-schedule.service";
export { default as filesyncJobService } from "./services/filesync-job.service";
export { default as filesyncEngineService } from "./services/filesync-engine.service";
export { default as filesyncCronService } from "./services/filesync-cron.service";

// Controllers
export { default as filesyncSourceController } from "./controllers/filesync-source.controller";
export { default as filesyncDestinationController } from "./controllers/filesync-destination.controller";
export { default as filesyncScheduleController } from "./controllers/filesync-schedule.controller";
export { default as filesyncJobController } from "./controllers/filesync-job.controller";

// Routes
export { createFileSyncSourceRoutes } from "./routes/filesync-source.routes";
export { createFileSyncDestinationRoutes } from "./routes/filesync-destination.routes";
export { createFileSyncRuleRoutes } from "./routes/filesync-rule.routes";
export { createFileSyncScheduleRoutes } from "./routes/filesync-schedule.routes";
export { createFileSyncJobRoutes } from "./routes/filesync-job.routes";

// Validators
export * from "./validators/filesync.validator";

// Connectors
export {
  createConnector,
  createSourceConnector,
  createDestinationConnector,
  SftpConnector,
  FtpConnector,
  S3Connector,
} from "./connectors";
export type { ConnectorType, Connector, ConnectorConfig } from "./connectors";
