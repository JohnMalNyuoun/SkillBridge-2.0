import { beforeEach, describe, expect, it, vi } from "vitest";

const databaseMocks = vi.hoisted(() => ({
  readyState: 0,
  host: "localhost",
  name: "skillbridge-test",
  replicaSetName: "skillbridge-test-rs",
  readPreferenceMode: "primary",
  connect: vi.fn(),
  disconnect: vi.fn(),
  ensureIndexes: vi.fn()
}));

vi.mock("mongoose", () => ({
  default: {
    connection: {
      get readyState() {
        return databaseMocks.readyState;
      },
      get host() {
        return databaseMocks.host;
      },
      get name() {
        return databaseMocks.name;
      },
      getClient() {
        return {
          options: {
            replicaSet: databaseMocks.replicaSetName
          },
          readPreference: {
            mode: databaseMocks.readPreferenceMode
          }
        };
      }
    },
    connect: databaseMocks.connect,
    disconnect: databaseMocks.disconnect
  }
}));

vi.mock("../../src/database/ensureIndexes.js", () => ({
  ensureDatabaseIndexes: databaseMocks.ensureIndexes
}));

import {
  connectToDatabase,
  getDatabaseDiagnostics,
  isDatabaseConnected
} from "../../src/database/connection.js";

describe("database readiness and index creation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    databaseMocks.readyState = 0;
    databaseMocks.connect.mockImplementation(async () => {
      databaseMocks.readyState = 1;
    });
    databaseMocks.ensureIndexes.mockResolvedValue(undefined);
  });

  it("reports readiness only after index creation completes", async () => {
    let finishIndexCreation: (() => void) | undefined;
    const indexCreation = new Promise<void>((resolve) => {
      finishIndexCreation = resolve;
    });
    databaseMocks.ensureIndexes.mockReturnValueOnce(indexCreation);

    const connectionTask = connectToDatabase("mongodb://localhost/test");
    await vi.waitFor(() => {
      expect(databaseMocks.ensureIndexes).toHaveBeenCalledOnce();
    });

    expect(isDatabaseConnected()).toBe(false);
    expect(finishIndexCreation).toBeDefined();
    finishIndexCreation?.();
    await connectionTask;

    expect(isDatabaseConnected()).toBe(true);
  });

  it("keeps readiness false when index creation fails", async () => {
    databaseMocks.ensureIndexes.mockRejectedValueOnce(
      new Error("Index creation failed.")
    );

    await expect(
      connectToDatabase("mongodb://localhost/test")
    ).rejects.toThrow("Index creation failed.");

    expect(databaseMocks.connect).toHaveBeenCalledOnce();
    expect(isDatabaseConnected()).toBe(false);
  });

  it("reports only host, database name, and state from the active Mongoose connection", () => {
    databaseMocks.readyState = 1;
    databaseMocks.host = "mongo.example.test";
    databaseMocks.name = "SkillBridge2";

    expect(getDatabaseDiagnostics()).toEqual({
      hostOrCluster: "mongo.example.test",
      databaseName: "SkillBridge2",
      connectionState: "connected",
      replicaSetName: "skillbridge-test-rs",
      readPreferenceMode: "primary"
    });
  });
});
