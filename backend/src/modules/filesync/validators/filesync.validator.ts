import Joi from "joi";

// ─── Cloud Source Validators ────────────────────────────────────────────────

/** Kiểm tra trường Google Drive khi tạo / test kho mới (trả thông báo lỗi hoặc null) */
function gdriveError(value: any, _isTest: boolean): string | null {
  if (value.gdrive_auth_type === "service_account") {
    if (!value.service_account_json) return "Cần JSON key của service account";
    try {
      const key = JSON.parse(value.service_account_json);
      if (key.type !== "service_account" || !key.client_email || !key.private_key) {
        return "JSON không phải key service account (thiếu type/client_email/private_key)";
      }
    } catch {
      return "JSON service account không hợp lệ";
    }
    if (!value.gdrive_drive_id && !value.gdrive_root_folder_id) {
      return "Service account cần Shared Drive ID (hoặc ít nhất thư mục gốc được chia sẻ) — service account không có dung lượng riêng";
    }
    return null;
  }
  if (value.gdrive_auth_type === "oauth") {
    return value.google_connect_token ? null : "Bấm \"Kết nối Google\" để đăng nhập tài khoản Google";
  }
  return "Chọn cách đăng nhập Google Drive";
}

export const createCloudSourceSchema = Joi.object({
  name: Joi.string()
    .min(1)
    .max(255)
    .required()
    .messages({ "any.required": "Source name is required" }),
  type: Joi.string()
    .valid("sftp", "ftp", "s3", "gdrive")
    .required()
    .messages({ "any.required": "Source type is required" }),
  // SFTP/FTP fields - optional, will be validated conditionally
  host: Joi.string().max(255).optional().allow(null, ""),
  port: Joi.number().integer().min(0).max(65535).optional().allow(null, 0),
  username: Joi.string().max(255).optional().allow(null, ""),
  password: Joi.string().optional().allow(null, ""),
  private_key: Joi.string().optional().allow(null, ""),
  // S3 fields - optional, will be validated conditionally
  bucket: Joi.string().max(255).optional().allow(null, ""),
  region: Joi.string().max(100).optional().allow(null, ""),
  endpoint: Joi.string().max(255).optional().allow(null, ""),
  access_key: Joi.string().max(255).optional().allow(null, ""),
  secret_key: Joi.string().max(255).optional().allow(null, ""),
  base_path: Joi.string().max(1000).optional().allow(null, ""),
  ftp_tls_mode: Joi.string().valid("none", "explicit", "implicit").optional().allow(null, ""),
  ftp_allow_self_signed: Joi.boolean().optional(),
  // Google Drive
  gdrive_auth_type: Joi.string().valid("service_account", "oauth").optional().allow(null, ""),
  service_account_json: Joi.string().max(20000).optional().allow(null, ""),
  google_connect_token: Joi.string().max(200).optional().allow(null, ""),
  gdrive_drive_id: Joi.string().max(500).optional().allow(null, ""),
  gdrive_root_folder_id: Joi.string().max(500).optional().allow(null, ""),
}).custom((value, helpers) => {
  // Custom validation based on type
  const { type } = value;

  if (type === "gdrive") {
    const err = gdriveError(value, false);
    if (err) return helpers.message({ custom: err });
  }

  if (type === "sftp" || type === "ftp") {
    if (!value.host) {
      return helpers.message({ custom: "Host is required for SFTP/FTP" });
    }
    if (!value.username) {
      return helpers.message({ custom: "Username is required for SFTP/FTP" });
    }
    if (!value.password) {
      return helpers.message({ custom: "Password is required for SFTP/FTP" });
    }
    // Set default port
    if (!value.port) {
      value.port = type === "sftp" ? 22 : 21;
    }
  }

  if (type === "s3") {
    if (!value.bucket) {
      return helpers.message({ custom: "Bucket is required for S3" });
    }
    if (!value.region) {
      return helpers.message({ custom: "Region is required for S3" });
    }
    if (!value.access_key) {
      return helpers.message({ custom: "Access key is required for S3" });
    }
    if (!value.secret_key) {
      return helpers.message({ custom: "Secret key is required for S3" });
    }
  }

  return value;
}, "Cloud source validation");

export const updateCloudSourceSchema = Joi.object({
  name: Joi.string().min(1).max(255),
  host: Joi.string().max(255).optional().allow(null, ""),
  port: Joi.number().integer().min(0).max(65535).optional().allow(null, 0),
  username: Joi.string().max(255).optional().allow(null, ""),
  password: Joi.string().optional().allow(null, ""),
  private_key: Joi.string().optional().allow(null, ""),
  bucket: Joi.string().max(255).optional().allow(null, ""),
  region: Joi.string().max(100).optional().allow(null, ""),
  endpoint: Joi.string().max(255).optional().allow(null, ""),
  access_key: Joi.string().max(255).optional().allow(null, ""),
  secret_key: Joi.string().max(255).optional().allow(null, ""),
  base_path: Joi.string().max(1000).optional().allow(null, ""),
  ftp_tls_mode: Joi.string().valid("none", "explicit", "implicit").optional().allow(null, ""),
  ftp_allow_self_signed: Joi.boolean().optional(),
  // Google Drive
  gdrive_auth_type: Joi.string().valid("service_account", "oauth").optional().allow(null, ""),
  service_account_json: Joi.string().max(20000).optional().allow(null, ""),
  google_connect_token: Joi.string().max(200).optional().allow(null, ""),
  gdrive_drive_id: Joi.string().max(500).optional().allow(null, ""),
  gdrive_root_folder_id: Joi.string().max(500).optional().allow(null, ""),
  is_active: Joi.boolean(),
}).min(1);

export const testSourceConnectionSchema = Joi.object({
  source_id: Joi.string().uuid().optional(),
  type: Joi.string()
    .valid("sftp", "ftp", "s3", "gdrive")
    .required()
    .messages({ "any.required": "Source type is required" }),
  host: Joi.string().max(255).optional().allow(null, ""),
  port: Joi.number().integer().min(0).max(65535).optional().allow(null, 0),
  username: Joi.string().max(255).optional().allow(null, ""),
  password: Joi.string().optional().allow(null, ""),
  private_key: Joi.string().optional().allow(null, ""),
  bucket: Joi.string().max(255).optional().allow(null, ""),
  region: Joi.string().max(100).optional().allow(null, ""),
  endpoint: Joi.string().max(255).optional().allow(null, ""),
  access_key: Joi.string().max(255).optional().allow(null, ""),
  secret_key: Joi.string().max(255).optional().allow(null, ""),
  base_path: Joi.string().max(1000).optional().allow(null, ""),
  ftp_tls_mode: Joi.string().valid("none", "explicit", "implicit").optional().allow(null, ""),
  ftp_allow_self_signed: Joi.boolean().optional(),
  // Google Drive
  gdrive_auth_type: Joi.string().valid("service_account", "oauth").optional().allow(null, ""),
  service_account_json: Joi.string().max(20000).optional().allow(null, ""),
  google_connect_token: Joi.string().max(200).optional().allow(null, ""),
  gdrive_drive_id: Joi.string().max(500).optional().allow(null, ""),
  gdrive_root_folder_id: Joi.string().max(500).optional().allow(null, ""),
}).custom((value, helpers) => {
  // Nếu có source_id, bỏ qua validation (lấy từ DB)
  if (value.source_id) {
    return value;
  }

  const { type } = value;

  if (type === "gdrive") {
    const err = gdriveError(value, true);
    if (err) return helpers.message({ custom: err });
  }

  if (type === "sftp" || type === "ftp") {
    if (!value.host) {
      return helpers.message({ custom: "Host is required for SFTP/FTP" });
    }
    if (!value.username) {
      return helpers.message({ custom: "Username is required for SFTP/FTP" });
    }
    if (!value.password) {
      return helpers.message({ custom: "Password is required for SFTP/FTP" });
    }
  }

  if (type === "s3") {
    if (!value.bucket) {
      return helpers.message({ custom: "Bucket is required for S3" });
    }
    if (!value.region) {
      return helpers.message({ custom: "Region is required for S3" });
    }
    if (!value.access_key) {
      return helpers.message({ custom: "Access key is required for S3" });
    }
    if (!value.secret_key) {
      return helpers.message({ custom: "Secret key is required for S3" });
    }
  }

  return value;
}, "Test connection validation");

// ─── Destination Validators ─────────────────────────────────────────────────

export const createDestinationSchema = Joi.object({
  name: Joi.string()
    .min(1)
    .max(255)
    .required()
    .messages({ "any.required": "Destination name is required" }),
  type: Joi.string()
    .valid("sftp", "ftp")
    .required()
    .messages({ "any.required": "Destination type is required" }),
  host: Joi.string()
    .min(1)
    .max(255)
    .required()
    .messages({ "any.required": "Host is required" }),
  port: Joi.number()
    .integer()
    .min(1)
    .max(65535)
    .when("type", {
      is: "sftp",
      then: Joi.any().default(22),
      otherwise: Joi.any().default(21),
    }),
  username: Joi.string()
    .min(1)
    .max(255)
    .required()
    .messages({ "any.required": "Username is required" }),
  password: Joi.string()
    .required()
    .messages({ "any.required": "Password is required" }),
  private_key: Joi.string().allow(null, "").optional(),
  base_path: Joi.string()
    .min(1)
    .max(1000)
    .required()
    .messages({ "any.required": "Base path is required" }),
  conflict_strategy: Joi.string()
    .valid("overwrite", "skip", "rename")
    .default("skip"),
});

export const updateDestinationSchema = Joi.object({
  name: Joi.string().min(1).max(255),
  host: Joi.string().min(1).max(255),
  port: Joi.number().integer().min(1).max(65535),
  username: Joi.string().min(1).max(255),
  password: Joi.string().optional().allow(null, ""),
  private_key: Joi.string().optional().allow(null, ""),
  base_path: Joi.string().min(1).max(1000),
  conflict_strategy: Joi.string().valid("overwrite", "skip", "rename"),
  is_active: Joi.boolean(),
}).min(1);

export const testDestinationConnectionSchema = Joi.object({
  type: Joi.string().valid("sftp", "ftp").required(),
  host: Joi.string().min(1).max(255).required(),
  port: Joi.number().integer().min(1).max(65535).required(),
  username: Joi.string().min(1).max(255).required(),
  password: Joi.string().required(),
  private_key: Joi.string().allow(null, "").optional(),
  base_path: Joi.string().max(1000).optional(),
});

// ─── Sync Rule Validators ───────────────────────────────────────────────────

export const createSyncRuleSchema = Joi.object({
  name: Joi.string()
    .min(1)
    .max(255)
    .required()
    .messages({ "any.required": "Rule name is required" }),
  source_id: Joi.string().uuid().optional().allow(null, ""),
  file_pattern: Joi.string()
    .min(1)
    .max(500)
    .required()
    .messages({ "any.required": "File pattern is required" }),
  sub_directory: Joi.string().max(500).optional().allow(null, ""),
  priority: Joi.number().integer().min(0).default(0),
});

export const updateSyncRuleSchema = Joi.object({
  name: Joi.string().min(1).max(255),
  source_id: Joi.string().uuid().allow(null, ""),
  file_pattern: Joi.string().min(1).max(500),
  sub_directory: Joi.string().max(500).allow(null, ""),
  priority: Joi.number().integer().min(0),
  is_active: Joi.boolean(),
}).min(1);

// ─── Schedule Validators ────────────────────────────────────────────────────

export const createScheduleSchema = Joi.object({
  destination_id: Joi.string()
    .uuid()
    .required()
    .messages({ "any.required": "Destination ID is required" }),
  cron_expression: Joi.string()
    .min(5)
    .max(100)
    .required()
    .messages({ "any.required": "Cron expression is required" }),
});

export const updateScheduleSchema = Joi.object({
  cron_expression: Joi.string().min(5).max(100),
  is_active: Joi.boolean(),
}).min(1);
