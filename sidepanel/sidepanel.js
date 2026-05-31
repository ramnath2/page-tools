const folderListEl = document.getElementById("folder-list");
const itemListEl = document.getElementById("item-list");
const emptyStateEl = document.getElementById("empty-state");
const activeFolderNameEl = document.getElementById("active-folder-name");
const activeFolderMetaEl = document.getElementById("active-folder-meta");
const folderActionsEl = document.getElementById("folder-actions");
const searchInputEl = document.getElementById("search-input");
const searchResultsHeaderEl = document.getElementById("search-results-header");
const searchResultsMetaEl = document.getElementById("search-results-meta");
const folderDialog = document.getElementById("folder-dialog");
const folderForm = document.getElementById("folder-form");
const folderNameInput = document.getElementById("folder-name-input");
const folderDialogTitle = document.getElementById("folder-dialog-title");
const itemDialog = document.getElementById("item-dialog");
const itemForm = document.getElementById("item-form");
const itemTextInput = document.getElementById("item-text-input");
const itemNoteInput = document.getElementById("item-note-input");
const itemFolderSelect = document.getElementById("item-folder-select");

let folders = [];
let activeFolderId = null;
let folderDialogMode = "create";
let editingFolderId = null;
let editingItemId = null;
let searchQuery = "";
let searchDebounce = null;

function sendMessage(message) {
  return chrome.runtime.sendMessage(message);
}

function formatDate(timestamp) {
  return new Date(timestamp).toLocaleString();
}

function typeLabel(type) {
  if (type === "highlight") return "Highlight";
  if (type === "screenshot") return "Screenshot";
  return "Selection";
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function downloadExport(payload) {
  const blob = new Blob([payload.content], { type: payload.mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = payload.filename;
  link.click();
  URL.revokeObjectURL(url);
}

async function loadFolders(selectId = activeFolderId) {
  const response = await sendMessage({ type: "LIST_FOLDERS" });
  folders = response.folders || [];
  renderFolders(selectId);
  return folders;
}

function renderFolders(selectId) {
  folderListEl.innerHTML = "";

  if (!folders.length) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "No folders yet. Click + to create one.";
    folderListEl.appendChild(empty);
    activeFolderId = null;
    if (!searchQuery) {
      renderItems([]);
    }
    return;
  }

  for (const folder of folders) {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = folder.name;
    button.dataset.folderId = folder.id;
    button.className = folder.id === selectId && !searchQuery ? "active" : "";
    button.addEventListener("click", () => {
      searchInputEl.value = "";
      searchQuery = "";
      selectFolder(folder.id);
    });
    li.appendChild(button);
    folderListEl.appendChild(li);
  }

  if (searchQuery) {
    return;
  }

  if (selectId && folders.some((folder) => folder.id === selectId)) {
    selectFolder(selectId);
  } else if (folders[0]) {
    selectFolder(folders[0].id);
  }
}

async function selectFolder(folderId) {
  searchQuery = "";
  searchResultsHeaderEl.classList.add("hidden");
  activeFolderId = folderId;

  Array.from(folderListEl.querySelectorAll("button")).forEach((button) => {
    button.classList.toggle("active", button.dataset.folderId === folderId);
  });

  const folder = folders.find((entry) => entry.id === folderId);
  if (!folder) {
    return;
  }

  activeFolderNameEl.textContent = folder.name;
  activeFolderMetaEl.textContent = `Updated ${formatDate(folder.updatedAt)}`;
  folderActionsEl.classList.remove("hidden");
  emptyStateEl.classList.add("hidden");
  itemListEl.classList.remove("hidden");

  const response = await sendMessage({
    type: "LIST_ITEMS",
    folderId
  });
  renderItems(response.items || [], { mode: "folder" });
}

function renderItems(items, options = { mode: "folder" }) {
  itemListEl.innerHTML = "";

  if (options.mode === "search") {
    folderActionsEl.classList.add("hidden");
    emptyStateEl.classList.add("hidden");
    itemListEl.classList.remove("hidden");
    searchResultsHeaderEl.classList.remove("hidden");
    searchResultsMetaEl.textContent = `${items.length} result${items.length === 1 ? "" : "s"} for "${searchQuery}"`;
    activeFolderNameEl.textContent = "Search";
    activeFolderMetaEl.textContent = "Results from all folders";
  }

  if (options.mode === "folder" && !activeFolderId) {
    emptyStateEl.classList.remove("hidden");
    itemListEl.classList.add("hidden");
    folderActionsEl.classList.add("hidden");
    activeFolderNameEl.textContent = "Select a folder";
    activeFolderMetaEl.textContent = "";
    return;
  }

  if (!items.length) {
    const li = document.createElement("li");
    li.className = "empty-state";
    li.textContent =
      options.mode === "search"
        ? "No matches found."
        : "Nothing saved in this folder yet.";
    itemListEl.appendChild(li);
    return;
  }

  for (const item of items) {
    const li = document.createElement("li");
    li.innerHTML = `
      ${options.mode === "search" ? `<span class="item-folder">${escapeHtml(item.folderName || "Unknown folder")}</span>` : ""}
      <span class="item-type">${typeLabel(item.type)}</span>
      ${
        item.type === "screenshot" && item.screenshotDataUrl
          ? `<img class="item-screenshot" src="${item.screenshotDataUrl}" alt="Saved screenshot" />`
          : `<p class="item-text">${escapeHtml(item.text || "(No text)")}</p>`
      }
      ${item.note ? `<p class="item-note">${escapeHtml(item.note)}</p>` : ""}
      <p class="item-meta">${escapeHtml(item.pageTitle || "Untitled page")}<br />${escapeHtml(item.url || "")}<br />Saved ${formatDate(item.createdAt)}</p>
      <div class="item-actions">
        ${options.mode === "search" ? `<button type="button" data-action="open-folder" class="secondary">Open folder</button>` : ""}
        <button type="button" data-action="edit">Edit</button>
        <button type="button" data-action="delete" class="danger">Delete</button>
      </div>
    `;

    li.querySelector('[data-action="edit"]').addEventListener("click", () =>
      openItemDialog(item)
    );
    li.querySelector('[data-action="delete"]').addEventListener("click", () =>
      deleteItem(item.id)
    );

    const openFolderBtn = li.querySelector('[data-action="open-folder"]');
    if (openFolderBtn) {
      openFolderBtn.addEventListener("click", () => {
        searchInputEl.value = "";
        searchQuery = "";
        searchResultsHeaderEl.classList.add("hidden");
        selectFolder(item.folderId);
      });
    }

    itemListEl.appendChild(li);
  }
}

async function runSearch(query) {
  searchQuery = query.trim();
  if (!searchQuery) {
    searchResultsHeaderEl.classList.add("hidden");
    if (activeFolderId) {
      await selectFolder(activeFolderId);
    } else {
      await loadFolders();
    }
    return;
  }

  Array.from(folderListEl.querySelectorAll("button")).forEach((button) => {
    button.classList.remove("active");
  });

  const response = await sendMessage({
    type: "SEARCH_ITEMS",
    query: searchQuery
  });
  renderItems(response.items || [], { mode: "search" });
}

async function exportActiveFolder(format) {
  if (!activeFolderId) {
    return;
  }
  const response = await sendMessage({
    type: "EXPORT_FOLDER",
    folderId: activeFolderId,
    format
  });
  if (response?.export) {
    downloadExport(response.export);
  }
}

function openFolderDialog(mode, folder = null) {
  folderDialogMode = mode;
  editingFolderId = folder?.id || null;
  folderDialogTitle.textContent = mode === "create" ? "New folder" : "Rename folder";
  folderNameInput.value = folder?.name || "";
  folderDialog.showModal();
  folderNameInput.focus();
}

async function saveFolderFromDialog(event) {
  event.preventDefault();
  const name = folderNameInput.value.trim();
  if (!name) {
    return;
  }

  if (folderDialogMode === "create") {
    const response = await sendMessage({ type: "CREATE_FOLDER", name });
    folderDialog.close();
    await loadFolders(response.folder.id);
    return;
  }

  await sendMessage({
    type: "RENAME_FOLDER",
    folderId: editingFolderId,
    name
  });
  folderDialog.close();
  await loadFolders(editingFolderId);
}

async function deleteActiveFolder() {
  if (!activeFolderId) {
    return;
  }
  const folder = folders.find((entry) => entry.id === activeFolderId);
  const confirmed = confirm(
    `Delete folder "${folder?.name}" and everything inside it? This cannot be undone.`
  );
  if (!confirmed) {
    return;
  }
  await sendMessage({ type: "DELETE_FOLDER", folderId: activeFolderId });
  activeFolderId = null;
  await loadFolders();
}

function openItemDialog(item) {
  editingItemId = item.id;
  itemTextInput.value = item.text || "";
  itemNoteInput.value = item.note || "";
  itemFolderSelect.innerHTML = folders
    .map(
      (folder) =>
        `<option value="${folder.id}" ${folder.id === item.folderId ? "selected" : ""}>${escapeHtml(folder.name)}</option>`
    )
    .join("");
  itemDialog.showModal();
}

async function saveItemFromDialog(event) {
  event.preventDefault();
  await sendMessage({
    type: "UPDATE_ITEM",
    itemId: editingItemId,
    updates: {
      text: itemTextInput.value.trim(),
      note: itemNoteInput.value.trim(),
      folderId: itemFolderSelect.value
    }
  });
  itemDialog.close();
  if (searchQuery) {
    await runSearch(searchQuery);
  } else {
    await loadFolders(activeFolderId);
  }
}

async function deleteItem(itemId) {
  const confirmed = confirm("Delete this saved item?");
  if (!confirmed) {
    return;
  }
  await sendMessage({ type: "DELETE_ITEM", itemId });
  if (searchQuery) {
    await runSearch(searchQuery);
  } else {
    await loadFolders(activeFolderId);
  }
}

document.getElementById("create-folder-btn").addEventListener("click", () => {
  openFolderDialog("create");
});

document.getElementById("rename-folder-btn").addEventListener("click", () => {
  const folder = folders.find((entry) => entry.id === activeFolderId);
  if (folder) {
    openFolderDialog("rename", folder);
  }
});

document.getElementById("delete-folder-btn").addEventListener("click", deleteActiveFolder);
document.getElementById("export-json-btn").addEventListener("click", () => exportActiveFolder("json"));
document.getElementById("export-md-btn").addEventListener("click", () => exportActiveFolder("markdown"));
document.getElementById("folder-cancel-btn").addEventListener("click", () => {
  folderDialog.close();
});
document.getElementById("item-cancel-btn").addEventListener("click", () => {
  itemDialog.close();
});

searchInputEl.addEventListener("input", () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    runSearch(searchInputEl.value);
  }, 250);
});

folderForm.addEventListener("submit", saveFolderFromDialog);
itemForm.addEventListener("submit", saveItemFromDialog);

loadFolders();
