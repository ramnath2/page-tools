importScripts("../lib/storage.js", "../lib/export.js");

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message, sender)
    .then(sendResponse)
    .catch((error) => sendResponse({ ok: false, error: error.message }));
  return true;
});

async function handleMessage(message, sender) {
  switch (message.type) {
    case "LIST_FOLDERS":
      return { ok: true, folders: await listFolders() };

    case "CREATE_FOLDER":
      return { ok: true, folder: await createFolder(message.name) };

    case "RENAME_FOLDER":
      return {
        ok: true,
        folder: await renameFolder(message.folderId, message.name)
      };

    case "DELETE_FOLDER":
      await deleteFolder(message.folderId);
      return { ok: true };

    case "LIST_ITEMS":
      return {
        ok: true,
        items: await listItemsByFolder(message.folderId)
      };

    case "ADD_ITEM": {
      const item = await addItem(message.item);
      await setLastUsedFolderId(item.folderId);
      return { ok: true, item };
    }

    case "UPDATE_ITEM":
      return {
        ok: true,
        item: await updateItem(message.itemId, message.updates)
      };

    case "DELETE_ITEM":
      await deleteItem(message.itemId);
      return { ok: true };

    case "GET_HIGHLIGHTS_FOR_URL":
      return {
        ok: true,
        items: await listHighlightItemsForUrl(message.url)
      };

    case "GET_LAST_FOLDER":
      return { ok: true, folderId: await getLastUsedFolderId() };

    case "GET_PREFERRED_FOLDER": {
      const preferred = await getPreferredFolderId(message.url || "");
      const siteDefault = await getSiteDefaultFolderId(message.url || "");
      return {
        ok: true,
        folderId: preferred.folderId,
        source: preferred.source,
        siteDefaultFolderId: siteDefault
      };
    }

    case "SET_SITE_DEFAULT":
      await setSiteDefaultFolderId(message.url, message.folderId || null);
      return { ok: true };

    case "SEARCH_ITEMS":
      return { ok: true, items: await searchItems(message.query || "") };

    case "EXPORT_FOLDER":
      return {
        ok: true,
        export: await exportFolder(message.folderId, message.format)
      };

    case "CAPTURE_SCREENSHOT": {
      const tab = sender.tab || (await getActiveTab());
      if (!tab?.windowId) {
        throw new Error("No active tab to capture");
      }
      const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
        format: "png"
      });
      const item = await addItem({
        folderId: message.folderId,
        type: "screenshot",
        text: message.note || "Screenshot",
        note: message.note || "",
        url: tab.url || "",
        pageTitle: tab.title || "",
        screenshotDataUrl: dataUrl
      });
      return { ok: true, item };
    }

    default:
      throw new Error(`Unknown message type: ${message.type}`);
  }
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}
