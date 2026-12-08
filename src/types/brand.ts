declare const __brand: unique symbol;

type Brand<T, TBrand extends string> = T & { readonly [__brand]: TBrand };

export type BoardId = Brand<string, "BoardId">;
export type NodeId = Brand<string, "NodeId">;
export type Timestamp = Brand<number, "Timestamp">;

export const asBoardId = (id: string): BoardId => id as BoardId;
export const asNodeId = (id: string): NodeId => id as NodeId;
export const asTimestamp = (ms: number): Timestamp => ms as Timestamp;

export const now = (): Timestamp => asTimestamp(Date.now());
