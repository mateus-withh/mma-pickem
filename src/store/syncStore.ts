import { create } from 'zustand'

/**
 * Contador que sobe toda vez que o realtime avisa de uma alteração no banco.
 * Páginas que buscam dados por conta própria (ex.: página do lutador) usam o contador
 * como gatilho para buscar de novo.
 */
export const useSyncStore = create<{ tick: number; bump: () => void }>((set) => ({
  tick: 0,
  bump: () => set((state) => ({ tick: state.tick + 1 })),
}))
