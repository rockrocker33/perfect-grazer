export interface StoredTrack {
    id: string;
    title: string;
    type: string;
    desc: string;
    color: string;
    blob: Blob; // Store the actual binary data
    date: number;
}

export class MusicStorageManager {
    private dbName = 'PerfectGrazerDB';
    private storeName = 'music_tracks';
    private version = 1;
    private db: IDBDatabase | null = null;

    constructor() {
        this.init();
    }

    private init(): Promise<void> {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.version);

            request.onupgradeneeded = (event) => {
                const db = (event.target as IDBOpenDBRequest).result;
                if (!db.objectStoreNames.contains(this.storeName)) {
                    db.createObjectStore(this.storeName, { keyPath: 'id' });
                }
            };

            request.onsuccess = (event) => {
                this.db = (event.target as IDBOpenDBRequest).result;
                resolve();
            };

            request.onerror = (event) => {
                console.error('IndexedDB error:', event);
                reject(event);
            };
        });
    }

    private async getDB(): Promise<IDBDatabase> {
        if (this.db) return this.db;
        await this.init();
        return this.db!;
    }

    public async saveTrack(file: File): Promise<StoredTrack> {
        const db = await this.getDB();

        const track: StoredTrack = {
            id: `local_${Date.now()}`,
            title: file.name.toUpperCase().replace(/\.[^/.]+$/, ""),
            type: 'LOCAL_IMPORT',
            desc: `Imported: ${file.name}`,
            color: 'from-green-500 to-emerald-600',
            blob: file, // File is a specific kind of Blob, compatible with Structured Clone algo
            date: Date.now()
        };

        return new Promise((resolve, reject) => {
            const transaction = db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const request = store.add(track);

            request.onsuccess = () => resolve(track);
            request.onerror = () => reject(request.error);
        });
    }

    public async getAllTracks(): Promise<StoredTrack[]> {
        const db = await this.getDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction([this.storeName], 'readonly');
            const store = transaction.objectStore(this.storeName);
            const request = store.getAll();

            request.onsuccess = () => {
                resolve(request.result as StoredTrack[]);
            };
            request.onerror = () => reject(request.error);
        });
    }

    public async deleteTrack(id: string): Promise<void> {
        const db = await this.getDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const request = store.delete(id);

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
}

export const musicStorage = new MusicStorageManager();
