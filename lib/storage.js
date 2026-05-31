const STORAGE_KEY = "pageToolsLibrary";

function createId() {
  return crypto.randomUUID();
}

function emptyLibrary() {
  return { folders: {}, items: {} };
}

async function getLibrary() {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return data[STORAGE_KEY] || emptyLibrary();
}

async function saveLibrary(library) {
  await chrome.storage.local.set({ [STORAGE_KEY]: library });
}

async function listFolders() {
  const library = await getLibrary();
  return Object.values(library.folders).sort(
    (a, b) => b.updatedAt - a.updatedAt
  );
}

async function createFolder(name) {
  const library = await getLibrary();
  const now = Date.now();
  const id = createId();
  const folder = {
    id,
    name: (name || "").trim() || "Untitled folder",
    createdAt: now,
    updatedAt: now
  };
  library.folders[id] = folder;
  await saveLibrary(library);
  return folder;
}

async function renameFolder(id, name) {
  const library = await getLibrary();
  const folder = library.folders[id];
  if (!folder) {
    throw new Error("Folder not found");
  }
  folder.name = (name || "").trim() || folder.name;
  folder.updatedAt = Date.now();
  await saveLibrary(library);
  return folder;
}

async function deleteFolder(id) {
  const library = await getLibrary();
  if (!library.folders[id]) {
    throw new Error("Folder not found");
  }
  delete library.folders[id];
  for (const [itemId, item] of Object.entries(library.items)) {
    if (item.folderId === id) {
      delete library.items[itemId];
    }
  }
  await saveLibrary(library);
}

async function addItem(data) {
  const library = await getLibrary();
  if (!library.folders[data.folderId]) {
    throw new Error("Folder not found");
  }
  const now = Date.now();
  const id = createId();
  const item = {
    id,
    folderId: data.folderId,
    type: data.type,
    text: data.text || "",
    note: data.note || "",
    url: data.url || "",
    pageTitle: data.pageTitle || "",
    color: data.color || "#fef08a",
    screenshotDataUrl: data.screenshotDataUrl || "",
    createdAt: now,
    updatedAt: now
  };
  library.items[id] = item;
  library.folders[data.folderId].updatedAt = now;
  await saveLibrary(library);
  return item;
}

async function updateItem(id, updates) {
  const library = await getLibrary();
  const item = library.items[id];
  if (!item) {
    throw new Error("Item not found");
  }
  if (updates.text !== undefined) item.text = updates.text;
  if (updates.note !== undefined) item.note = updates.note;
  if (updates.folderId !== undefined) {
    if (!library.folders[updates.folderId]) {
      throw new Error("Folder not found");
    }
    item.folderId = updates.folderId;
    library.folders[updates.folderId].updatedAt = Date.now();
  }
  item.updatedAt = Date.now();
  await saveLibrary(library);
  return item;
}

async function deleteItem(id) {
  const library = await getLibrary();
  const item = library.items[id];
  if (!item) {
    throw new Error("Item not found");
  }
  delete library.items[id];
  if (library.folders[item.folderId]) {
    library.folders[item.folderId].updatedAt = Date.now();
  }
  await saveLibrary(library);
}

async function listItemsByFolder(folderId) {
  const library = await getLibrary();
  return Object.values(library.items)
    .filter((item) => item.folderId === folderId)
    .sort((a, b) => b.createdAt - a.createdAt);
}

async function listHighlightItemsForUrl(url) {
  const library = await getLibrary();
  return Object.values(library.items).filter(
    (item) =>
      item.type === "highlight" && item.url === url && item.text.trim().length > 0
  );
}

async function getLastUsedFolderId() {
  const data = await chrome.storage.local.get("lastUsedFolderId");
  return data.lastUsedFolderId || null;
}

async function setLastUsedFolderId(folderId) {
  await chrome.storage.local.set({ lastUsedFolderId: folderId });
}
