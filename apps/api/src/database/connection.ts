import type { Logger } from "pino";
import mongoose from "mongoose";
import { ensureDatabaseIndexes } from "./ensureIndexes.js";

let databaseReady = false;

export interface DatabaseDiagnostics {
  hostOrCluster: string | null;
  databaseName: string | null;
  connectionState: "disconnected" | "connected" | "connecting" | "disconnecting" | "unknown";
  replicaSetName: string | null;
  readPreferenceMode: string;
}

export function getDatabaseDiagnostics(): DatabaseDiagnostics {
  const { host, name, readyState } = mongoose.connection;
  const client = mongoose.connection.getClient();
  const connectionState =
    readyState === 0
      ? "disconnected"
      : readyState === 1
        ? "connected"
        : readyState === 2
          ? "connecting"
          : readyState === 3
            ? "disconnecting"
            : "unknown";

  return {
    hostOrCluster: host || null,
    databaseName: name || null,
    connectionState,
    replicaSetName: client.options.replicaSet || null,
    readPreferenceMode: client.readPreference.mode
  };
}

export async function connectToDatabase(uri: string): Promise<void> {
  databaseReady = false;

  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000
    });
  }

  await ensureDatabaseIndexes();
  databaseReady = true;
}

export async function disconnectFromDatabase(): Promise<void> {
  databaseReady = false;

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1 && databaseReady;
}

export function registerDatabaseEvents(logger: Logger): void {
  mongoose.connection.on("connected", () => {
    logger.info("MongoDB connection established.");
  });

  mongoose.connection.on("disconnected", () => {
    logger.warn("MongoDB connection disconnected.");
  });

  mongoose.connection.on("error", (error: Error) => {
    logger.error({ err: error }, "MongoDB connection error.");
  });
}
