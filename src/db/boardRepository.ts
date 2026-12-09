import * as Crypto from 'expo-crypto';
import { BoardRow } from './schema';
import { Board } from '@/types/canvas';
import { asBoardId, asTimestamp, BoardId, now } from '@/types/brand';
import { getDatabase } from './client';

function mapRowToBoard(row: BoardRow): Board {
    return {
        id: asBoardId(row.id),
        title: row.title,
        createdAt: asTimestamp(row.created_at),
        updatedAt: asTimestamp(row.updated_at),
        isDeleted: Boolean(row.is_deleted)
    };
};

export async function getAllBoards(): Promise<Board[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<BoardRow>(
        `SELECT * FROM boards WHERE is_deleted = 0 ORDER BY updated_at DESC`
    );

    return rows.map(mapRowToBoard);
}

export async function createBoard(title: string): Promise<Board> {
    const id = asBoardId(Crypto.randomUUID());
    const timestamp = now();

    const db = await getDatabase();
    await db.runAsync(`INSERT INTO boards (id, title, created_at, updated_at, is_deleted) VALUES (?,?,?,?,0);`, [id, title, timestamp, timestamp])

    return {
        id,
        title,
        createdAt: timestamp,
        updatedAt: timestamp,
        isDeleted: false
    }
}

export async function updateBoardTitle(id: BoardId, title: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(`UPDATE boards SET title = ?, updated_at = ? WHERE id = ?;`, [
        title, now(), id
    ])
}

export async function deleteBoard(id: BoardId): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(`UPDATE boards SET is_deleted = 1, updated_at = ? WHERE id = ?;`, [
        now(), id
    ])
}