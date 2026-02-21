import { create } from 'zustand';
import { AgentMessage } from '@/types';

interface AgentStore {
  messages: AgentMessage[];
  isLoading: boolean;
  model: string;
  addMessage: (message: AgentMessage) => void;
  setLoading: (loading: boolean) => void;
  setModel: (model: string) => void;
  clearMessages: () => void;
}

export const useAgentStore = create<AgentStore>((set) => ({
  messages: [],
  isLoading: false,
  model: 'claude-3-5-sonnet',
  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  setLoading: (loading) => set({ isLoading: loading }),
  setModel: (model) => set({ model }),
  clearMessages: () => set({ messages: [] }),
}));
