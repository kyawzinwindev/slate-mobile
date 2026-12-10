import { getNodesByBoard, softDeleteNode, upsertNode } from "@/db/nodeRepository";
import { BoardId, NodeId, now } from "@/types/brand";
import { CanvasNode, Point } from "@/types/canvas";
import { create } from "zustand";
import { useHistoryStore } from "./useHistoryStore";

interface CanvasStoreState {
  activeBoardId: BoardId | null;
  nodes: CanvasNode[];
  selectedNodeId: NodeId | null;
  viewport: { x: number; y: number; scale: number };
  isLoading: boolean;

  loadBoardNodes: (boardId: BoardId) => Promise<void>;
  selectNode: (nodeId: NodeId | null) => void;
  setViewport: (viewport: { x: number; y: number; scale: number }) => void;

  addNode: (node: CanvasNode) => Promise<void>;
  moveNode: (nodeId: NodeId, from: Point, to: Point) => Promise<void>;
  updateNode: (
    nodeId: NodeId,
    before: Partial<CanvasNode>,
    after: Partial<CanvasNode>,
  ) => Promise<void>;
  deleteNode: (nodeId: NodeId) => Promise<void>;

  undo: () => Promise<void>;
  redo: () => Promise<void>;
}

export const useCanvasStore = create<CanvasStoreState>((set, get) => ({
  activeBoardId: null,
  nodes: [],
  selectedNodeId: null,
  viewport: { x: 0, y: 0, scale: 1 },
  isLoading: false,

  loadBoardNodes: async (boardId) => {
    set({ isLoading: true, activeBoardId: boardId, selectedNodeId: null });
    useHistoryStore.getState().clearHistory();

    try {
      const nodes = await getNodesByBoard(boardId);
      set({ nodes, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  selectNode: (nodeId) => set({ selectedNodeId: nodeId }),
  setViewport: (viewport) => set({ viewport }),

  addNode: async (node) => {
    set((state) => ({
      nodes: [...state.nodes, node],
      selectedNodeId: node.id,
    }));

    useHistoryStore.getState().pushCommand({ kind: "ADD_NODE", node });
    await upsertNode(node);
  },

  moveNode: async (nodeId, from, to) => {
    const target = get().nodes.find((node) => node.id === nodeId);
    if (!target) return;

    const updatedNode: CanvasNode = {
      ...target,
      x: to.x,
      y: to.y,
      updatedAt: now(),
      syncStatus: "pending",
    };

    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === nodeId ? updatedNode : node,
      ),
    }));

    useHistoryStore.getState().pushCommand({
      kind: "MOVE_NODE",
      nodeId,
      from,
      to,
    });

    await upsertNode(updatedNode);
  },

  updateNode: async (nodeId, before, after) => {
    const target = get().nodes.find((node) => node.id === nodeId);
    if (!target) return;

    const updatedNode = {
      ...target,
      ...after,
      updatedAt: now(),
      syncStatus: "pending",
    } as CanvasNode;

    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === nodeId ? updatedNode : node,
      ),
    }));

    useHistoryStore.getState().pushCommand({
      kind: "UPDATE_NODE",
      nodeId,
      before,
      after,
    });

    await upsertNode(updatedNode);
  },

  deleteNode: async (nodeId) => {
    const target = get().nodes.find((node) => node.id === nodeId);
    if (!target) return;

    const deletedAt = now();

    set((state) => ({
      nodes: state.nodes.filter((node) => node.id !== nodeId),
      selectedNodeId:
        state.selectedNodeId === nodeId ? null : state.selectedNodeId,
    }));

    useHistoryStore.getState().pushCommand({
      kind: 'DELETE_NODE',
      node: {...target, isDeleted: true, updatedAt: deletedAt}
    });

    await softDeleteNode(nodeId, deletedAt);
  },

  undo: async () => {
    const command = useHistoryStore.getState().popUndo();
    if(!command) return;

    const timestamp = now();

    switch(command.kind){
      case 'ADD_NODE': {
        set((state) => ({
          nodes: state.nodes.filter((node) => node.id !== command.node.id),
          selectedNodeId: state.selectedNodeId === command.node.id ? null : state.selectedNodeId,
        }));

        await softDeleteNode(command.node.id, timestamp);
        break;
      }

      case 'MOVE_NODE': {
        const target = get().nodes.find((node) => node.id === command.nodeId);
        if(!target) return;

        const reverted: CanvasNode = {
          ...target,
          x: command.from.x,
          y: command.from.y,
          updatedAt: timestamp,
          syncStatus: 'pending'
        };

        set((state) => ({
          nodes: state.nodes.map((node) => node.id === command.nodeId ? reverted : node),
        }));

        await upsertNode(reverted);
        break;
      }

      case 'UPDATE_NODE': {
        const target = get().nodes.find((node) => node.id === command.nodeId);
        if(!target) return;

        const reverted = {
          ...target,
          ...command.before,
          updatedAt: timestamp,
          syncStatus: 'pending'
        } as CanvasNode;

        set((state) => ({
          nodes: state.nodes.map((node) => node.id === command.nodeId ? reverted : node),
        }));

        await upsertNode(reverted);
        break;
      }

      case 'DELETE_NODE': {
        const restored: CanvasNode = {
          ...command.node,
          isDeleted: false,
          updatedAt: timestamp,
          syncStatus: 'pending'
        };

        set((state) => ({
          nodes: [...state.nodes, restored],
        }));

        await upsertNode(restored);
        break;
      }
    };
  },

  redo: async () => {
    const command = useHistoryStore.getState().popRedo();
    if(!command) return;

    const timestamp = now();

    switch(command.kind){
      case 'ADD_NODE': {
        const restored: CanvasNode = {
          ...command.node,
          isDeleted: false,
          updatedAt: timestamp,
          syncStatus: 'pending'
        };

        set((state) => ({
          nodes: [...state.nodes, restored],
        }));

        await upsertNode(restored);
        break;
      }

      case 'MOVE_NODE': {
        const target = get().nodes.find((node) => node.id === command.nodeId);
        if(!target) return;

        const moved: CanvasNode = {
          ...target,
          x: command.to.x,
          y: command.to.y,
          updatedAt: timestamp,
          syncStatus: 'pending'
        };

        set((state) => ({
          nodes: state.nodes.map((node) => node.id === command.nodeId ? moved : node)
        }));

        await upsertNode(moved);
        break;
      }

      case 'UPDATE_NODE': {
        const target = get().nodes.find((node) => node.id === command.nodeId);
        if(!target) return;

        const updated = {
          ...target,
          ...command.after,
          updatedAt: timestamp,
          syncStatus: 'pending'
        } as CanvasNode;

        set((state) => ({
          nodes: state.nodes.map((node) => node.id === command.nodeId ? updated : node)
        }));

        await upsertNode(updated);
        break;
      }

      case 'DELETE_NODE': {
        set((state) => ({
          nodes: state.nodes.filter((node) => node.id === command.node.id),
          selectedNodeId: state.selectedNodeId === command.node.id ? null : state.selectedNodeId
        }));

        await softDeleteNode(command.node.id, timestamp);
        break;
      }
    }
  },
}));
