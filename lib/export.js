const SITE_DEFAULTS_KEY = "pageToolsSiteDefaults";

function normalizeSiteKey(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

async function getSiteDefaultFolderId(url) {
  const host = normalizeSiteKey(url);
  if (!host) {
    return null;
  }
  const data = await chrome.storage.local.get(SITE_DEFAULTS_KEY);
  return data[SITE_DEFAULTS_KEY]?.[host] || null;
}

async function setSiteDefaultFolderId(url, folderId) {
  const host = normalizeSiteKey(url);
  if (!host) {
    return;
  }
  const data = await chrome.storage.local.get(SITE_DEFAULTS_KEY);
  const defaults = { ...(data[SITE_DEFAULTS_KEY] || {}) };
  if (folderId) {
    defaults[host] = folderId;
  } else {
    delete defaults[host];
  }
  await chrome.storage.local.set({ [SITE_DEFAULTS_KEY]: defaults });
}

async function getPreferredFolderId(url) {
  const siteDefault = await getSiteDefaultFolderId(url);
  if (siteDefault) {
    const library = await getLibrary();
    if (library.folders[siteDefault]) {
      return { folderId: siteDefault, source: "site" };
    }
  }
  const lastUsed = await getLastUsedFolderId();
  if (lastUsed) {
    const library = await getLibrary();
    if (library.folders[lastUsed]) {
      return { folderId: lastUsed, source: "lastUsed" };
    }
  }
  return { folderId: null, source: null };
}

async function searchItems(query) {
  const library = await getLibrary();
  const needle = query.toLowerCase().trim();
  if (!needle) {
    return [];
  }

  return Object.values(library.items)
    .filter((item) => {
      const folderName = library.folders[item.folderId]?.name || "";
      const haystack = [
        item.text,
        item.note,
        item.url,
        item.pageTitle,
        folderName,
        item.type
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    })
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((item) => ({
      ...item,
      folderName: library.folders[item.folderId]?.name || "Unknown folder"
    }));
}

function exportFolderAsJson(folder, items) {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: "Page Tools",
      version: "1.2.0",
      folder,
      itemCount: items.length,
      items
    },
    null,
    2
  );
}

function exportFolderAsMarkdown(folder, items) {
  const lines = [
    `# ${folder.name}`,
    "",
    `Exported from Page Tools on ${new Date().toLocaleString()}`,
    "",
    "---",
    ""
  ];

  for (const item of items) {
    const typeLabel =
      item.type === "highlight"
        ? "Highlight"
        : item.type === "screenshot"
          ? "Screenshot"
          : "Selection";

    lines.push(`## ${typeLabel} — ${item.pageTitle || "Untitled page"}`, "");

    if (item.type === "screenshot") {
      lines.push(
        "_Screenshot saved in extension library._",
        "",
        "Use **Export JSON** for a full backup that includes image data.",
        ""
      );
    } else if (item.text) {
      lines.push(
        ...item.text.split("\n").map((line) => `> ${line}`),
        ""
      );
    }

    if (item.note) {
      lines.push(`**Note:** ${item.note}`, "");
    }

    lines.push(
      `- **URL:** ${item.url || "(none)"}`,
      `- **Saved:** ${new Date(item.createdAt).toLocaleString()}`,
      "",
      "---",
      ""
    );
  }

  return lines.join("\n");
}

async function exportFolder(folderId, format) {
  const library = await getLibrary();
  const folder = library.folders[folderId];
  if (!folder) {
    throw new Error("Folder not found");
  }
  const items = await listItemsByFolder(folderId);

  if (format === "markdown") {
    return {
      filename: `${sanitizeFilename(folder.name)}.md`,
      mimeType: "text/markdown;charset=utf-8",
      content: exportFolderAsMarkdown(folder, items)
    };
  }

  return {
    filename: `${sanitizeFilename(folder.name)}.json`,
    mimeType: "application/json;charset=utf-8",
    content: exportFolderAsJson(folder, items)
  };
}

function sanitizeFilename(name) {
  return (name || "export")
    .trim()
    .replace(/[<>:"/\\|?*]+/g, "-")
    .replace(/\s+/g, "-")
    .slice(0, 60) || "export";
}
