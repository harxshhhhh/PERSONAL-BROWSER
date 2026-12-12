const itemsContainer = document.getElementById("items");
const emptyMessage = document.getElementById("emptyMessage");
const sectionTitle = document.getElementById("sectionTitle");

let currentType = "bookmarks";

function formatDate(value) {
    if (!value) return "";

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
}

function formatBytes(bytes) {
    if (!bytes || bytes < 0) return "Size unknown";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) {
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function createItem(item, type) {
    const card = document.createElement("article");
    card.className = "item";

    const info = document.createElement("div");
    info.className = "item-info";

    const title = document.createElement("div");
    title.className = "item-title";
    title.textContent = item.title || item.filename || item.url || "Untitled";

    const url = document.createElement("div");
    url.className = "item-url";
    url.textContent = item.url || "";

    const date = document.createElement("div");
    date.className = "item-date";

    if (type === "downloads") {
        const percent = Math.max(0, Math.min(100, item.percent || 0));
        const state = item.state === "completed"
            ? "Completed"
            : item.state === "cancelled"
                ? "Cancelled"
                : item.state === "interrupted"
                    ? "Interrupted"
                    : "Downloading";

        date.textContent =
            `${state} · ${formatBytes(item.receivedBytes)} / ${formatBytes(item.totalBytes)} · ${formatDate(item.startedAt)}`;

        info.append(title, url, date);

        if (item.state === "progressing") {
            const progress = document.createElement("progress");
            progress.className = "download-progress";
            progress.max = 100;
            progress.value = percent;
            info.appendChild(progress);

            const progressLabel = document.createElement("div");
            progressLabel.className = "item-date";
            progressLabel.textContent = item.totalBytes
                ? `${percent}%`
                : "Downloading…";
            info.appendChild(progressLabel);
        }
    } else {
        date.textContent = formatDate(
            type === "bookmarks" ? item.savedAt : item.visitedAt
        );
        info.append(title, url, date);
    }

    card.appendChild(info);

    if (type === "bookmarks") {
        const remove = document.createElement("button");
        remove.className = "remove";
        remove.textContent = "Remove";
        remove.addEventListener("click", async () => {
            await window.harsh.removeBookmark(item.url);
            render("bookmarks");
        });
        card.appendChild(remove);
    }

    if (type === "downloads") {
        const actions = document.createElement("div");
        actions.className = "download-actions";

        if (item.state === "completed") {
            const open = document.createElement("button");
            open.textContent = "Open";
            open.addEventListener("click", async () => {
                const result = await window.harsh.openDownload(item.id);
                if (!result.success) alert(result.message);
            });

            const reveal = document.createElement("button");
            reveal.textContent = "Show in folder";
            reveal.addEventListener("click", () => {
                window.harsh.revealDownload(item.id);
            });

            actions.append(open, reveal);
        }

        card.appendChild(actions);
    }

    if (type !== "downloads") {
        info.addEventListener("click", () => {
            window.harsh.openLibraryURL(item.url);
        });
    }

    return card;
}

async function render(type) {
    currentType = type;
    itemsContainer.innerHTML = "";

    sectionTitle.textContent = type === "bookmarks"
        ? "Bookmarks"
        : type === "history"
            ? "Browsing History"
            : "Downloads";

    document.getElementById("showBookmarks").disabled = type === "bookmarks";
    document.getElementById("showHistory").disabled = type === "history";
    document.getElementById("showDownloads").disabled = type === "downloads";

    document.getElementById("clearHistory").style.display =
        type === "history" ? "inline-block" : "none";

    let items = [];

    if (type === "bookmarks") {
        items = await window.harsh.getBookmarks();
    } else if (type === "history") {
        items = await window.harsh.getHistory();
    } else {
        items = await window.harsh.getDownloads();
    }

    items.forEach(item => {
        itemsContainer.appendChild(createItem(item, type));
    });

    emptyMessage.style.display = items.length ? "none" : "block";
    emptyMessage.textContent = type === "bookmarks"
        ? "No bookmarks saved yet. Use the ★ button while browsing."
        : type === "history"
            ? "No browsing history yet."
            : "No downloads yet. Download a file from a website to see it here.";
}

document.getElementById("showBookmarks").addEventListener("click", () => {
    render("bookmarks");
});

document.getElementById("showHistory").addEventListener("click", () => {
    render("history");
});

document.getElementById("showDownloads").addEventListener("click", () => {
    render("downloads");
});

document.getElementById("clearHistory").addEventListener("click", async () => {
    const confirmed = confirm("Clear all normal browsing history?");
    if (!confirmed) return;

    await window.harsh.clearHistory();
    render("history");
});

window.harsh.onLibraryShow(type => render(type));
window.harsh.onDownloadsChanged(() => {
    if (currentType === "downloads") render("downloads");
});

const initialType = new URLSearchParams(window.location.search).get("type");
render(["history", "downloads"].includes(initialType) ? initialType : "bookmarks");
