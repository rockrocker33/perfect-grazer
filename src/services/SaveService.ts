import type { StarNode } from '../game/data/StarMapData';

export interface GameSaveData {
    nodes: StarNode[];
    highScore: number;
}

export interface ISaveService {
    save(data: GameSaveData): Promise<void>;
    load(): Promise<GameSaveData | null>;
}

export class BrowserSaveService implements ISaveService {
    private key = 'perfect-grazer-save';

    async save(data: GameSaveData): Promise<void> {
        localStorage.setItem(this.key, JSON.stringify(data));
    }

    async load(): Promise<GameSaveData | null> {
        const data = localStorage.getItem(this.key);
        return data ? JSON.parse(data) : null;
    }
}

// Placeholder for Electron/Node-based saving
export class FileSaveService implements ISaveService {
    // In a real Electron app, this would use IPC to talk to main process fs
    async save(data: GameSaveData): Promise<void> {
        console.log('[FileSaveService] Write to disk:', data);
        // Simulation: Trigger download for web fallback?
        // const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
        // const url = URL.createObjectURL(blob);
        // const a = document.createElement('a');
        // a.href = url;
        // a.download = 'save.json';
        // a.click();
    }

    async load(): Promise<GameSaveData | null> {
        console.log('[FileSaveService] Read from disk');
        return null;
    }
}

// Factory to switch contexts
export const getSaveService = (): ISaveService => {
    // Check if running in Electron or config
    const isElectron = false; // logic to detect
    if (isElectron) {
        return new FileSaveService();
    }
    return new BrowserSaveService();
};
