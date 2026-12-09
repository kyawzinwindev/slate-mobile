import {
  CanvasNode,
  SyncStatus,
} from "@/types/canvas";
import { NodeRow } from "./schema";
import {
  asBoardId,
  asNodeId,
  asTimestamp,
  BoardId,
  NodeId,
  now,
  Timestamp,
} from "@/types/brand";
import { getDatabase } from "./client";

export * as Crypto from "expo-crypto";

function mapRowToNode(row: NodeRow): CanvasNode {
  const data = JSON.parse(row.payload);
  const base = {
    id: asNodeId(row.id),
    boardId: asBoardId(row.board_id),
    x: row.x,
    y: row.y,
    width: row.width,
    height: row.height,
    zIndex: row.z_index,
    syncStatus: row.sync_status as SyncStatus,
    createdAt: asTimestamp(row.created_at),
    updatedAt: asTimestamp(row.updated_at),
    isDeleted: Boolean(row.is_deleted),
  };

  switch (row.type) {
    case "sticky":
      return {
        ...base,
        type: "sticky",
        content: data.content,
        backgroundColor: data.backgroundColor,
        fontSize: data.fontSize,
      };
    case "stroke":
      return {
        ...base,
        type: "stroke",
        points: data.points,
        strokeColor: data.strokeColor,
        strokeWidth: data.strokeWidth,
      };
    case "voice":
      return {
        ...base,
        type: "voice",
        localUri: data.localUri,
        durationMs: data.durationMs,
        waveForm: data.waveForm,
        transcript: data.transcript,
      };
    default:
      throw new Error(`Unknown node type in database: ${row.type}`);
  }
}

function serializeNodePayload(node: CanvasNode): string {
  switch (node.type) {
    case "sticky":
      return JSON.stringify({
        content: node.content,
        backgroundColor: node.backgroundColor,
        fontSize: node.fontSize,
      });
    case "stroke":
      return JSON.stringify({
        points: node.points,
        strokeColor: node.strokeColor,
        strokeWidth: node.strokeWidth,
      });
    case "voice":
      return JSON.stringify({
        localUri: node.localUri,
        durationMs: node.durationMs,
        waveForm: node.waveForm,
        transcript: node.transcript,
      });
  }
}

export async function getNodesByBoard(boardId: BoardId): Promise<CanvasNode[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<NodeRow>(
    `
        SELECT * FROM nodes WHERE board_id = ? AND is_deleted = 0 ORDER BY z_index ASC
        `,
    [boardId],
  );

  return rows.map(mapRowToNode);
}

export async function upsertNode(node: CanvasNode): Promise<void> {
    const db = await getDatabase();
    const payload = serializeNodePayload(node);

    await db.runAsync(
    `INSERT INTO nodes (
      id, board_id, type, x, y, width, height, z_index,
      sync_status, payload, created_at, updated_at, is_deleted
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      x = excluded.x,
      y = excluded.y,
      width = excluded.width,
      height = excluded.height,
      z_index = excluded.z_index,
      sync_status = excluded.sync_status,
      payload = excluded.payload,
      updated_at = excluded.updated_at,
      is_deleted = excluded.is_deleted;`,
    [
      node.id,
      node.boardId,
      node.type,
      node.x,
      node.y,
      node.width,
      node.height,
      node.zIndex,
      node.syncStatus,
      payload,
      node.createdAt,
      node.updatedAt,
      node.isDeleted ? 1 : 0, 
    ]
  );
}

export async function softDeleteNode(
  id: NodeId,
  updatedAt: Timestamp,
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE nodes SET is_deleted = 1, updated_at = ? WHERE id = ?;`,
    [updatedAt, id],
  );
}
