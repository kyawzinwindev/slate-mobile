import { create } from "zustand";
import { CanvasCommand, HistoryState } from "@/types/history";

interface HistoryStoreState extends HistoryState<CanvasCommand> {
  pushCommand: (command: CanvasCommand) => void;
  popUndo: () => CanvasCommand | undefined;
  popRedo: () => CanvasCommand | undefined;
  clearHistory: () => void;
}

const DEFAULT_MAX_DEPTH = 50;

export const useHistoryStore = create<HistoryStoreState>((set, get) => ({
  past: [],
  future: [],
  maxDepth: DEFAULT_MAX_DEPTH,

  pushCommand: (command) =>
    set((state) => ({
      past: [...state.past, command].slice(-state.maxDepth),
      future: [],
    })),

  popUndo: () => {
    const { past, future } = get();
    if (past.length === 0) return undefined;

    const command = past[past.length - 1];
    set({
      past: past.slice(0, -1),
      future: [command, ...future],
    });
    return command;
  },

  popRedo: () => {
    const { past, future } = get();
    if(future.length === 0) return undefined;

    const [command, ...restFuture] = future;
    set({
        past: [...past, command], 
        future: restFuture
    })

    return command;
  },

  clearHistory: () => set({past: [], future: []}),
}));
