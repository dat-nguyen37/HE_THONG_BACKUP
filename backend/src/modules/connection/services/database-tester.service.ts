import { DatabaseType, TestConnectionDTO, TestConnectionResult } from '../types/connection.types';

/**
 * Database Tester Service
 * Test kết nối đến các loại database
 */
const databaseTester = {
  async test(data: TestConnectionDTO): Promise<TestConnectionResult> {
    const start = Date.now();

    try {
      switch (data.type) {
        case 'postgresql':
          return await this.testPostgreSQL(data, start);
        case 'mysql':
          return await this.testMySQL(data, start);
        case 'mongodb':
          return await this.testMongoDB(data, start);
        case 'mssql':
          return await this.testMSSQL(data, start);
        default:
          return { success: false, message: `Loại CSDL không được hỗ trợ: ${data.type}` };
      }
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Kiểm tra kết nối thất bại',
      };
    }
  },

  /** Đọc dung lượng CSDL — lỗi (thiếu quyền…) chỉ bỏ qua, không làm hỏng kết quả kiểm tra kết nối */
  async readSize(fn: () => Promise<unknown>): Promise<number | undefined> {
    try {
      const n = Number(await fn());
      return Number.isFinite(n) && n >= 0 ? n : undefined;
    } catch {
      return undefined;
    }
  },

  async testPostgreSQL(data: TestConnectionDTO, start: number): Promise<TestConnectionResult> {
    try {
      const { Client } = await import('pg');
      const client = new Client({
        host: data.host,
        port: data.port,
        user: data.username,
        password: data.password,
        database: data.databaseName,
        connectionTimeoutMillis: 5000,
        ssl: false,
      });

      await client.connect();
      await client.query('SELECT NOW() as time');
      const latencyMs = Date.now() - start;
      const sizeBytes = await this.readSize(async () =>
        (await client.query('SELECT pg_database_size(current_database()) AS size')).rows[0]?.size,
      );
      await client.end();

      return {
        success: true,
        message: 'Kết nối PostgreSQL thành công',
        latencyMs,
        sizeBytes,
      };
    } catch (error: any) {
      return {
        success: false,
        message: `PostgreSQL: ${error.message}`,
      };
    }
  },

  async testMySQL(data: TestConnectionDTO, start: number): Promise<TestConnectionResult> {
    try {
      const mysql = await import('mysql2/promise');
      const connection = await mysql.createConnection({
        host: data.host,
        port: data.port,
        user: data.username,
        password: data.password,
        database: data.databaseName,
        connectTimeout: 5000,
      });

      await connection.query('SELECT NOW() as time');
      const latencyMs = Date.now() - start;
      const sizeBytes = await this.readSize(async () => {
        const [rows]: any = await connection.query(
          'SELECT COALESCE(SUM(data_length + index_length), 0) AS size FROM information_schema.tables WHERE table_schema = DATABASE()',
        );
        return rows[0]?.size;
      });
      await connection.end();

      return {
        success: true,
        message: 'Kết nối MySQL thành công',
        latencyMs,
        sizeBytes,
      };
    } catch (error: any) {
      return {
        success: false,
        message: `MySQL: ${error.message}`,
      };
    }
  },

  async testMongoDB(data: TestConnectionDTO, start: number): Promise<TestConnectionResult> {
    try {
      const { MongoClient } = await import('mongodb');

      // Use URI if provided (for mongodb+srv), otherwise build URL
      let url: string;
      if (data.uri) {
        url = data.uri;
      } else if (data.username && data.password) {
        url = `mongodb://${data.username}:${data.password}@${data.host}:${data.port}/${data.databaseName}?authSource=admin`;
      } else {
        url = `mongodb://${data.host}:${data.port}/${data.databaseName}`;
      }

      const client = new MongoClient(url, {
        serverSelectionTimeoutMS: 5000,
        directConnection: !data.uri, // directConnection only for non-SRV
      });

      await client.connect();
      await client.db(data.databaseName).command({ ping: 1 });
      const latencyMs = Date.now() - start;
      // dataSize (dữ liệu chưa nén) + indexSize — totalSize/storageSize là số nén trên đĩa, chỉ cập nhật sau checkpoint
      const sizeBytes = await this.readSize(async () => {
        const s: any = await client.db(data.databaseName).command({ dbStats: 1 });
        return (s.dataSize ?? 0) + (s.indexSize ?? 0);
      });
      await client.close();

      return {
        success: true,
        message: 'Kết nối MongoDB thành công',
        latencyMs,
        sizeBytes,
      };
    } catch (error: any) {
      return {
        success: false,
        message: `MongoDB: ${error.message}`,
      };
    }
  },

  async testMSSQL(data: TestConnectionDTO, start: number): Promise<TestConnectionResult> {
    try {
      const { Connection, Request } = await import('tedious');

      return new Promise((resolve) => {
        const config = {
          server: data.host,
          options: {
            port: data.port,
            database: data.databaseName,
            encrypt: false,
            trustServerCertificate: true,
            connectTimeout: 5000,
          },
          authentication: {
            type: 'default' as const,
            options: {
              userName: data.username,
              password: data.password,
            },
          },
        };

        const connection = new Connection(config);

        connection.on('connect', (err) => {
          if (err) {
            resolve({
              success: false,
              message: `MSSQL: ${err.message}`,
            });
          } else {
            const latencyMs = Date.now() - start;
            const done = (sizeBytes?: number) => {
              connection.close();
              resolve({ success: true, message: 'Kết nối MSSQL thành công', latencyMs, sizeBytes });
            };
            // Trang 8 KB; data + log của CSDL hiện tại
            let size: number | undefined;
            const request = new Request('SELECT SUM(CAST(size AS bigint)) * 8192 AS size FROM sys.database_files', (reqErr) =>
              done(reqErr ? undefined : size),
            );
            request.on('row', (columns: any[]) => {
              const n = Number(columns[0]?.value);
              if (Number.isFinite(n)) size = n;
            });
            connection.execSql(request);
          }
        });

        connection.connect();
      });
    } catch (error: any) {
      return {
        success: false,
        message: `MSSQL: ${error.message}`,
      };
    }
  },
};

export default databaseTester;
