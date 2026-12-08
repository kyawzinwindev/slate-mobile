import { BoardId, NodeId, Timestamp } from "./brand"

export interface Board {
    readonly id: BoardId;
    title: string;
    createdAt: Timestamp;
    updatedAt: Timestamp;
    isDeleted: boolean
}

export type SyncStatus = 'synced' | 'pending' | 'conflict';
export interface Point  {
    readonly x: number;
    readonly y: number;
}

export interface ViewportTransform {
    translateX: number;
    translateY: number;
    scale: number
}

interface BaseNode {
    readonly id: NodeId;
    readonly boardId: BoardId;
    x: number;
    y: number;
    width: number;
    height: number;
    zIndex: number;
    syncStatus: SyncStatus;
    createdAt: Timestamp;
    updatedAt: Timestamp;
    isDeleted: boolean
}

export interface StickyNoteNode extends BaseNode {
    readonly type: 'sticky';
    content: string;
    backgroundColor: string;
    fontSize: number
}

export interface StrokePathNode extends BaseNode {
    readonly type: 'stroke';
    points: readonly Point[];
    strokeColor: string; 
    strokeWidth: number
}

export interface VoiceMemoNode extends BaseNode {
    readonly type: 'voice';
    localUri: string;
    durationMs: number;
    waveForm: readonly number[];
    transcript?: string
}

export type CanvasNode = StickyNoteNode | StrokePathNode | VoiceMemoNode;
export type NewNodeInput<T extends CanvasNode['type']> = Omit<
    Extract<CanvasNode, {type: T}>,
    'id'| 'syncStatus' | 'createdAt' | 'updatedAt' | 'isDeleted'
>