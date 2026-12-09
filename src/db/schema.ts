import { SyncStatus } from "@/types/canvas";

export const CREATE_BOARDS_TABLE_SQL = `
    CREATE TABLE IF NOT EXISTS boards (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        is_deleted INTEGER NOT NULL DEFAULT 0
    );
`;

export const CREATE_NODES_TABLE_SQL = `
    CREATE TABLE IF NOT EXISTS nodes (
        id TEXT PRIMARY KEY,
        board_id TEXT NOT NULL,
        type TEXT NOT NULL,
        x REAL NOT NULL, y REAL NOT NULL, width REAL NOT NULL, height REAL NOT NULL,
        z_index INTEGER NOT NULL,
        sync_status TEXT NOT NULL,
        payload TEXT NOT NULL,
        created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
        is_deleted INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
    );
`;

export const CREATE_INDEX_NODES_SQL = `
    CREATE INDEX IF NOT EXISTS idx_nodes_board_id ON nodes(board_id);
`;

export interface BoardRow {
    id: string;
    title: string;
    created_at: number;
    updated_at: number;
    is_deleted: number;
};

export interface NodeRow {
    id: string;
    board_id: string;
    type: string;
    x: number;
    y: number;
    width: number;
    height: number;
    z_index: number;
    sync_status: string;
    payload: string;
    created_at: number;
    updated_at: number;
    is_deleted: number;
};