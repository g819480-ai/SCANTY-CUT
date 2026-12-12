export type StoredProject = {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  mediaType: "video" | "image";
  mediaBlob: Blob;
  audioBlob?: Blob;
  overlayBlob?: Blob;
  thumbnailBlob?: Blob;
  state: Record<string, unknown>;
};

const databaseName = "scanty-cut-projects";
const storeName = "projects";
const version = 1;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, version);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(storeName)) {
        database.createObjectStore(storeName, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open project storage."));
  });
}

export async function listProjects(): Promise<StoredProject[]> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction(storeName, "readonly").objectStore(storeName).getAll();
    request.onsuccess = () => resolve((request.result as StoredProject[]).sort((a, b) => b.updatedAt - a.updatedAt));
    request.onerror = () => reject(request.error ?? new Error("Could not read projects."));
  });
}

export async function getProject(id: string): Promise<StoredProject | undefined> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction(storeName, "readonly").objectStore(storeName).get(id);
    request.onsuccess = () => resolve(request.result as StoredProject | undefined);
    request.onerror = () => reject(request.error ?? new Error("Could not read project."));
  });
}

export async function saveProject(project: StoredProject): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction(storeName, "readwrite").objectStore(storeName).put(project);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error("Could not save project."));
  });
}

export async function deleteProject(id: string): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction(storeName, "readwrite").objectStore(storeName).delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error("Could not delete project."));
  });
}

export async function clearProjects(): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction(storeName, "readwrite").objectStore(storeName).clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error("Could not clear project storage."));
  });
}
