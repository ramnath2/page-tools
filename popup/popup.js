const darkModeToggle = document.getElementById("dark-mode");
const readabilityToggle = document.getElementById("readability");
const pageTitleEl = document.getElementById("page-title");
const pageUrlEl = document.getElementById("page-url");
const statusEl = document.getElementById("status");
const copyUrlBtn = document.getElementById("copy-url");
const copyTitleBtn = document.getElementById("copy-title");
const folderSelect = document.getElementById("folder-select");
const newFolderNameInput = document.getElementById("new-folder-name");
const saveNoteInput = document.getElementById("save-note");
const saveSelectionBtn = document.getElementById("save-selection-btn");
const highlightSelectionBtn = document.getElementById("highlight-selection-btn");
const screenshotBtn = document.getElementById("screenshot-btn");
const openLibraryBtn = document.getElementById("open-library-btn");
const rememberSiteFolderCheckbox = document.getElementById("remember-site-folder");
const siteDefaultHintEl = document.getElementById("site-default-hint");

let currentTabUrl = "";

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.style.color = isError ? "#fca5a5" : "#86efac";
  if (message) {
    setTimeout(() => {
      if (statusEl.textContent === message) {
        statusEl.textContent = "";
      }
    }, 2400);
  }
}

function sendMessage(message) {
  return chrome.runtime.sendMessage(message);
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function sendToActiveTab(message) {
  const tab = await getActiveTab();
  if (!tab?.id) {
    throw new Error("No active tab");
  }
  return chrome.tabs.sendMessage(tab.id, message);
}

async function loadPageInfo() {
  try {
    const info = await sendToActiveTab({ type: "GET_PAGE_INFO" });
    pageTitleEl.textContent = info.title || "Untitled page";
    pageUrlEl.textContent = info.url || "";
  } catch {
    const tab = await getActiveTab();
    pageTitleEl.textContent = tab?.title || "Cannot read this page";
    pageUrlEl.textContent = tab?.url || "";
  }
}

async function loadFolders() {
  const tab = await getActiveTab();
  currentTabUrl = tab?.url || "";

  const [{ folders }, preferred] = await Promise.all([
    sendMessage({ type: "LIST_FOLDERS" }),
    sendMessage({ type: "GET_PREFERRED_FOLDER", url: currentTabUrl })
  ]);

  folderSelect.innerHTML = "";

  if (!folders.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Create a folder below";
    folderSelect.appendChild(option);
    rememberSiteFolderCheckbox.checked = false;
    siteDefaultHintEl.textContent = "";
    return;
  }

  const selectedId = preferred.folderId || folders[0]?.id;

  for (const folder of folders) {
    const option = document.createElement("option");
    option.value = folder.id;
    option.textContent = folder.name;
    if (folder.id === selectedId) {
      option.selected = true;
    }
    folderSelect.appendChild(option);
  }

  const hasSiteDefault =
    preferred.siteDefaultFolderId &&
    folders.some((folder) => folder.id === preferred.siteDefaultFolderId);

  rememberSiteFolderCheckbox.checked = Boolean(hasSiteDefault);
  updateSiteDefaultHint(preferred.source, hasSiteDefault);
}

function updateSiteDefaultHint(source, hasSiteDefault) {
  if (!currentTabUrl || currentTabUrl.startsWith("chrome")) {
    siteDefaultHintEl.textContent = "Site defaults work on normal web pages.";
    return;
  }

  let host = "this site";
  try {
    host = new URL(currentTabUrl).hostname;
  } catch {
    // keep fallback label
  }

  if (hasSiteDefault) {
    siteDefaultHintEl.textContent = `Default folder for ${host} is set.`;
    return;
  }

  if (source === "lastUsed") {
    siteDefaultHintEl.textContent = `Using your last used folder. Check the box to pin one for ${host}.`;
    return;
  }

  siteDefaultHintEl.textContent = `Optionally pin a default folder for ${host}.`;
}

async function syncSiteDefault() {
  if (!currentTabUrl || currentTabUrl.startsWith("chrome")) {
    return;
  }

  if (rememberSiteFolderCheckbox.checked) {
    const folderId = folderSelect.value;
    if (!folderId) {
      rememberSiteFolderCheckbox.checked = false;
      setStatus("Pick a folder before setting a site default.", true);
      return;
    }
    await sendMessage({
      type: "SET_SITE_DEFAULT",
      url: currentTabUrl,
      folderId
    });
    siteDefaultHintEl.textContent = `Default folder for ${new URL(currentTabUrl).hostname} saved.`;
    return;
  }

  await sendMessage({
    type: "SET_SITE_DEFAULT",
    url: currentTabUrl,
    folderId: null
  });
  siteDefaultHintEl.textContent = "Site default cleared.";
}

async function resolveFolderId() {
  const newFolderName = newFolderNameInput.value.trim();
  if (newFolderName) {
    const response = await sendMessage({
      type: "CREATE_FOLDER",
      name: newFolderName
    });
    newFolderNameInput.value = "";
    await loadFolders();
    folderSelect.value = response.folder.id;
    return response.folder.id;
  }

  const folderId = folderSelect.value;
  if (!folderId) {
    throw new Error("Choose a folder or enter a new folder name.");
  }
  return folderId;
}

async function loadSettings() {
  const settings = await chrome.storage.sync.get({
    darkMode: false,
    readability: false
  });

  darkModeToggle.checked = settings.darkMode;
  readabilityToggle.checked = settings.readability;

  try {
    await sendToActiveTab({ type: "APPLY_SETTINGS", settings });
  } catch {
    setStatus("Open a normal web page to apply display tools.", true);
  }
}

async function saveSettings() {
  const settings = {
    darkMode: darkModeToggle.checked,
    readability: readabilityToggle.checked
  };

  await chrome.storage.sync.set(settings);

  try {
    await sendToActiveTab({ type: "APPLY_SETTINGS", settings });
    setStatus("Display settings saved.");
  } catch {
    setStatus("Display settings saved. Reload the page to apply.");
  }
}

async function copyText(text, label) {
  await navigator.clipboard.writeText(text);
  setStatus(`${label} copied.`);
}

async function saveSelection(saveType) {
  try {
    if (saveType === "highlight") {
      const response = await sendToActiveTab({
        type: "OPEN_SAVE_FOR_SELECTION",
        saveType: "highlight"
      });
      if (!response?.ok) {
        throw new Error(response?.error || "Select text on the page first.");
      }
      setStatus("Save dialog opened on the page.");
      return;
    }

    const folderId = await resolveFolderId();
    const note = saveNoteInput.value.trim();
    const tab = await getActiveTab();

    let selectedText = "";
    try {
      const selection = await sendToActiveTab({ type: "GET_SELECTION" });
      selectedText = selection.text || "";
    } catch {
      throw new Error("Cannot read selection on this page.");
    }

    if (!selectedText) {
      throw new Error("Select some text on the page first.");
    }

    await sendMessage({
      type: "ADD_ITEM",
      item: {
        folderId,
        type: "selection",
        text: selectedText,
        note,
        url: tab?.url || "",
        pageTitle: tab?.title || ""
      }
    });

    saveNoteInput.value = "";
    setStatus("Selected text saved to folder.");
  } catch (error) {
    setStatus(error.message || "Could not save selection.", true);
  }
}

async function captureScreenshot() {
  try {
    const folderId = await resolveFolderId();
    const note = saveNoteInput.value.trim();
    await sendMessage({
      type: "CAPTURE_SCREENSHOT",
      folderId,
      note
    });
    saveNoteInput.value = "";
    setStatus("Screenshot saved to folder.");
  } catch (error) {
    setStatus(error.message || "Could not capture screenshot.", true);
  }
}

async function openLibrary() {
  const tab = await getActiveTab();
  if (tab?.windowId) {
    await chrome.sidePanel.open({ windowId: tab.windowId });
  }
  setStatus("Library opened in the side panel.");
}

darkModeToggle.addEventListener("change", saveSettings);
readabilityToggle.addEventListener("change", saveSettings);
saveSelectionBtn.addEventListener("click", () => saveSelection("selection"));
highlightSelectionBtn.addEventListener("click", () => saveSelection("highlight"));
screenshotBtn.addEventListener("click", captureScreenshot);
openLibraryBtn.addEventListener("click", openLibrary);
rememberSiteFolderCheckbox.addEventListener("change", syncSiteDefault);
folderSelect.addEventListener("change", async () => {
  if (rememberSiteFolderCheckbox.checked) {
    await syncSiteDefault();
  }
});

copyUrlBtn.addEventListener("click", async () => {
  const tab = await getActiveTab();
  if (tab?.url) {
    await copyText(tab.url, "URL");
  }
});

copyTitleBtn.addEventListener("click", async () => {
  const tab = await getActiveTab();
  if (tab?.title) {
    await copyText(tab.title, "Title");
  }
});

loadPageInfo();
loadSettings();
loadFolders();
