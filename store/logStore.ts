import { create } from 'zustand';

interface LogStore {
  logs: string[];
  isStreaming: boolean;
  addLog: (log: string) => void;
  clearLogs: () => void;
  setStreaming: (streaming: boolean) => void;
  streamLog: (log: string, delayMs?: number) => Promise<void>;
}

export const useLogStore = create<LogStore>((set, get) => ({
  logs: [],
  isStreaming: false,
  addLog: (log) => set((state) => ({ logs: [...state.logs, log] })),
  clearLogs: () => set({ logs: [] }),
  setStreaming: (streaming) => set({ isStreaming: streaming }),
  streamLog: async (log, delayMs = 300) => {
    await new Promise((r) => setTimeout(r, delayMs));
    set((state) => ({ logs: [...state.logs, log] }));
  },
}));
