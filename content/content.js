const STYLE_ID = "page-tools-styles";
const HIGHLIGHT_CLASS = "page-tools-highlight";
const TOOLBAR_ID = "page-tools-selection-toolbar";
const DIALOG_ID = "page-tools-save-dialog";

let pendingRange = null;
let pendingSelectedText = "";

function applyStyles(settings) {
  let styleEl = document.getElementById(STYLE_ID);

  if (!settings.darkMode && !settings.readability) {
    styleEl?.remove();
    return;
  }

  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = STYLE_ID;
    document.documentElement.appendChild(styleEl);
  }

  const rules = [];

  if (settings.darkMode) {
    rules.push(`
      html {
        filter: invert(1) hue-rotate(180deg) !important;
        background: #111 !important;
      }
      img, video, picture, canvas, svg, iframe {
        filter: invert(1) hue-rotate(180deg) !important;
      }
    `);
  }

  if (settings.readability) {
    rules.push(`
      body {
        max-width: 720px !important;
        margin: 0 auto !important;
        padding: 2rem 1.25rem !important;
        line-height: 1.7 !important;
        font-size: 18px !important;
      }
    `);
  }

  styleEl.textContent = rules.join("\n");
}

function sendMessage(message) {
  return chrome.runtime.sendMessage(message);
}

function getSelectionText() {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) {
    return "";
  }
  return selection.toString().trim();
}

function cloneRange(range) {
  return range.cloneRange();
}

function removeToolbar() {
  document.getElementById(TOOLBAR_ID)?.remove();
}

function removeDialog() {
  document.getElementById(DIALOG_ID)?.remove();
}

function positionNearSelection(element) {
  const selection = window.getSelection();
  if (!selection?.rangeCount) {
    return;
  }
  const rect = selection.getRangeAt(0).getBoundingClientRect();
  const top = Math.max(8, rect.bottom + window.scrollY + 8);
  const left = Math.max(8, rect.left + window.scrollX);
  element.style.top = `${top}px`;
  element.style.left = `${left}px`;
}

function showSelectionToolbar(asHighlight) {
  removeToolbar();
  const toolbar = document.createElement("div");
  toolbar.id = TOOLBAR_ID;
  toolbar.className = "page-tools-toolbar";
  toolbar.innerHTML = `
    <button type="button" data-action="save-highlight">Highlight & save</button>
    <button type="button" data-action="save-text">Save text</button>
    <button type="button" data-action="cancel">×</button>
  `;
  document.documentElement.appendChild(toolbar);
  positionNearSelection(toolbar);

  toolbar.addEventListener("mousedown", (event) => event.preventDefault());

  toolbar.querySelector('[data-action="save-highlight"]').addEventListener(
    "click",
    () => openSaveDialog("highlight")
  );
  toolbar.querySelector('[data-action="save-text"]').addEventListener(
    "click",
    () => openSaveDialog("selection")
  );
  toolbar.querySelector('[data-action="cancel"]').addEventListener("click", () => {
    removeToolbar();
    window.getSelection()?.removeAllRanges();
  });

  if (asHighlight) {
    openSaveDialog("highlight");
  }
}

async function openSaveDialog(saveType) {
  const selection = window.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) {
    return;
  }

  pendingSelectedText = selection.toString().trim();
  if (!pendingSelectedText) {
    return;
  }

  pendingRange = cloneRange(selection.getRangeAt(0));
  removeToolbar();
  removeDialog();

  const [{ folders }, preferred] = await Promise.all([
    sendMessage({ type: "LIST_FOLDERS" }),
    sendMessage({ type: "GET_PREFERRED_FOLDER", url: location.href })
  ]);
  const preferredFolderId = preferred.folderId || "";

  const dialog = document.createElement("div");
  dialog.id = DIALOG_ID;
  dialog.className = "page-tools-dialog-backdrop";
  dialog.innerHTML = `
    <div class="page-tools-dialog" role="dialog" aria-labelledby="pt-dialog-title">
      <h2 id="pt-dialog-title">${saveType === "highlight" ? "Save highlight" : "Save selected text"}</h2>
      <p class="page-tools-preview">${escapeHtml(pendingSelectedText.slice(0, 180))}${pendingSelectedText.length > 180 ? "…" : ""}</p>
      <label class="page-tools-field">
        <span>Folder</span>
        <select id="pt-folder-select">
          <option value="">Select a folder…</option>
          ${folders
            .map(
              (folder) =>
                `<option value="${folder.id}" ${folder.id === preferredFolderId ? "selected" : ""}>${escapeHtml(folder.name)}</option>`
            )
            .join("")}
        </select>
      </label>
      <label class="page-tools-field">
        <span>New folder name</span>
        <input id="pt-new-folder" type="text" placeholder="Leave blank to use selected folder" />
      </label>
      <label class="page-tools-field">
        <span>Note</span>
        <textarea id="pt-note" rows="3" placeholder="Add a note (optional)"></textarea>
      </label>
      ${
        saveType === "highlight"
          ? `<label class="page-tools-field">
        <span>Highlight color</span>
        <input id="pt-color" type="color" value="#fef08a" />
      </label>`
          : ""
      }
      <div class="page-tools-dialog-actions">
        <button type="button" class="page-tools-btn-secondary" data-action="cancel">Cancel</button>
        <button type="button" class="page-tools-btn-primary" data-action="save">Save</button>
      </div>
      <p class="page-tools-dialog-status" id="pt-dialog-status"></p>
    </div>
  `;

  document.documentElement.appendChild(dialog);

  dialog.querySelector('[data-action="cancel"]').addEventListener("click", () => {
    removeDialog();
    pendingRange = null;
  });

  dialog.querySelector('[data-action="save"]').addEventListener("click", async () => {
    const statusEl = dialog.querySelector("#pt-dialog-status");
    statusEl.textContent = "Saving…";

    try {
      let folderId = dialog.querySelector("#pt-folder-select").value;
      const newFolderName = dialog.querySelector("#pt-new-folder").value.trim();

      if (newFolderName) {
        const created = await sendMessage({
          type: "CREATE_FOLDER",
          name: newFolderName
        });
        folderId = created.folder.id;
      }

      if (!folderId) {
        throw new Error("Choose or create a folder first.");
      }

      const note = dialog.querySelector("#pt-note").value.trim();
      const color =
        saveType === "highlight"
          ? dialog.querySelector("#pt-color").value
          : "#fef08a";

      const response = await sendMessage({
        type: "ADD_ITEM",
        item: {
          folderId,
          type: saveType === "highlight" ? "highlight" : "selection",
          text: pendingSelectedText,
          note,
          url: location.href,
          pageTitle: document.title,
          color
        }
      });

      if (saveType === "highlight" && pendingRange) {
        applyHighlightToRange(pendingRange, response.item.id, color);
      }

      removeDialog();
      pendingRange = null;
      window.getSelection()?.removeAllRanges();
    } catch (error) {
      statusEl.textContent = error.message || "Could not save.";
    }
  });
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function applyHighlightToRange(range, itemId, color) {
  const mark = document.createElement("mark");
  mark.className = HIGHLIGHT_CLASS;
  mark.dataset.itemId = itemId;
  mark.style.backgroundColor = color;
  mark.title = "Saved highlight — open Page Tools library to edit";

  try {
    range.surroundContents(mark);
  } catch {
    const fragment = range.extractContents();
    mark.appendChild(fragment);
    range.insertNode(mark);
  }
}

function findTextNodeMatch(text) {
  const needle = text.trim();
  if (!needle) {
    return null;
  }

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        if (!node.nodeValue?.trim()) {
          return NodeFilter.FILTER_REJECT;
        }
        if (node.parentElement?.closest(`.${HIGHLIGHT_CLASS}`)) {
          return NodeFilter.FILTER_REJECT;
        }
        if (
          node.parentElement &&
          ["SCRIPT", "STYLE", "NOSCRIPT"].includes(node.parentElement.tagName)
        ) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  while (walker.nextNode()) {
    const node = walker.currentNode;
    const index = node.nodeValue.indexOf(needle);
    if (index === -1) {
      continue;
    }
    const range = document.createRange();
    range.setStart(node, index);
    range.setEnd(node, index + needle.length);
    return range;
  }

  return null;
}

async function restoreHighlightsForPage() {
  const response = await sendMessage({
    type: "GET_HIGHLIGHTS_FOR_URL",
    url: location.href
  });

  for (const item of response.items || []) {
    if (document.querySelector(`[data-item-id="${item.id}"]`)) {
      continue;
    }
    const range = findTextNodeMatch(item.text);
    if (range) {
      applyHighlightToRange(range, item.id, item.color || "#fef08a");
    }
  }
}

document.addEventListener("mouseup", (event) => {
  if (
    event.target.closest(".page-tools-toolbar") ||
    event.target.closest(".page-tools-dialog")
  ) {
    return;
  }

  setTimeout(() => {
    const text = getSelectionText();
    if (text) {
      showSelectionToolbar(false);
    } else if (!document.getElementById(DIALOG_ID)) {
      removeToolbar();
    }
  }, 10);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    removeToolbar();
    removeDialog();
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "GET_PAGE_INFO") {
    sendResponse({
      title: document.title,
      url: location.href
    });
    return;
  }

  if (message.type === "APPLY_SETTINGS") {
    applyStyles(message.settings);
    sendResponse({ ok: true });
    return;
  }

  if (message.type === "GET_SETTINGS") {
    chrome.storage.sync.get(
      { darkMode: false, readability: false },
      (settings) => {
        applyStyles(settings);
        sendResponse(settings);
      }
    );
    return true;
  }

  if (message.type === "GET_SELECTION") {
    sendResponse({ text: getSelectionText() });
    return;
  }

  if (message.type === "OPEN_SAVE_FOR_SELECTION") {
    const text = getSelectionText();
    if (!text) {
      sendResponse({ ok: false, error: "Select some text on the page first." });
      return;
    }
    openSaveDialog(message.saveType || "selection");
    sendResponse({ ok: true });
    return;
  }
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "sync") return;
  chrome.storage.sync.get(
    { darkMode: false, readability: false },
    applyStyles
  );
});

chrome.storage.sync.get({ darkMode: false, readability: false }, applyStyles);
restoreHighlightsForPage();
