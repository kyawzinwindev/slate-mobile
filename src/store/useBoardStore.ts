import { create } from 'zustand';
import { createBoard, deleteBoard, getAllBoards, updateBoardTitle } from '@/db/boardRepository';
import { BoardId, now } from '@/types/brand';
import { Board } from '@/types/canvas';

interface BoardStoreState {
    boards: Board[];
    isLoading: boolean;
    loadBoards: () => Promise<void>;
    addBoard:(title: string) => Promise<Board>;
    renameBoard:(id: BoardId, title: string) => Promise<void>;
    removeBoard:(id: BoardId) => Promise<void>;
}

export const useBoardStore = create<BoardStoreState>((set) => ({
    boards: [],
    isLoading: false,

    loadBoards: async () => {
        set({isLoading: true});
        try{
            const boards = await getAllBoards();
            set({boards, isLoading: false})
        } catch (error) {
            set({isLoading: false});
            throw error;
        }
    },

    addBoard: async (title) => {
        const newBoard = await createBoard(title);
        set((state) => ({
            boards: [newBoard, ...state.boards],
        }));
        return newBoard;
    },

    renameBoard: async (id, title) => {
        const updatedAt = now();
        set((state) => ({
            boards: state.boards.map((board) => 
                board.id === id 
                    ? {...board, title, updatedAt}
                    : board
            ),
        }));
        await updateBoardTitle(id, title);
    },

    removeBoard: async(id) => {
        set((state) => ({
            boards: state.boards.filter((board) => board.id !== id),
        }));
        await deleteBoard(id);
    }
}));