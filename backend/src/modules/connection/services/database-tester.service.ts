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
          return { success: false, message: `Unsupported database type: ${data.type}` };
      }
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Connection test failed',
      };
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
      const result = await client.query('SELECT NOW() as time');
      await client.end();

      return {
        success: true,
        message: `PostgreSQL connected at ${result.rows[0].time}`,
        latencyMs: Date.now() - start,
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

      const [rows] = await connection.query('SELECT NOW() as time');
      await connection.end();

      return {
        success: true,
        message: `MySQL connected at ${(rows as any)[0].time}`,
        latencyMs: Date.now() - start,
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
      await client.close();

      return {
        success: true,
        message: 'MongoDB connection successful',
        latencyMs: Date.now() - start,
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
      const { Connection } = await import('tedious');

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
            connection.close();
            resolve({
              success: true,
              message: 'MSSQL connection successful',
              latencyMs: Date.now() - start,
            });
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
