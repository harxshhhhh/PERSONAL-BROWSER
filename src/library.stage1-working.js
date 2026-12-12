const itemsContainer = document.getElementById("items");
const emptyMessage = document.getElementById("emptyMessage");
const sectionTitle = document.getElementById("sectionTitle");

let currentType = "bookmarks";

function formatDate(value) {
    if (!value) return "";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleString();
}

function createItem(item, type) {
    const card = document.createElement("article");
    card.className = "item";

    const info = document.createElement("div");
    info.className = "item-info";

    const title = document.createElement("div");
    title.className = "item-title";
    title.textContent = item.title || item.url;

    const url = document.createElement("div");
    url.className = "item-url";
    url.textContent = item.url;

    const date = document.createElement("div");
    date.className = "item-date";
    date.textContent = formatDate(
        type === "bookmarks" ? item.savedAt : item.visitedAt
    );

    info.append(title, url, date);

    info.addEventListener("click", () => {
        window.harsh.openLibraryURL(item.url);
    });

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

    return card;
}

async function render(type) {
    currentType = type;
    itemsContainer.innerHTML = "";

    const isBookmarks = type === "bookmarks";
    sectionTitle.textContent = isBookmarks ? "Bookmarks" : "Browsing History";

    document.getElementById("showBookmarks").disabled = isBookmarks;
    document.getElementById("showHistory").disabled = !isBookmarks;
    document.getElementById("clearHistory").style.display =
        isBookmarks ? "none" : "inline-block";

    const items = isBookmarks
        ? await window.harsh.getBookmarks()
        : await window.harsh.getHistory();

    items.forEach(item => {
        itemsContainer.appendChild(createItem(item, type));
    });

    emptyMessage.style.display = items.length ? "none" : "block";
    emptyMessage.textContent = isBookmarks
        ? "No bookmarks saved yet. Use the ★ button while browsing."
        : "No browsing history yet.";
}

document.getElementById("showBookmarks").addEventListener("click", () => {
    render("bookmarks");
});

document.getElementById("showHistory").addEventListener("click", () => {
    render("history");
});

document.getElementById("clearHistory").addEventListener("click", async () => {
    const confirmed = confirm("Clear all normal browsing history?");
    if (!confirmed) return;

    await window.harsh.clearHistory();
    render("history");
});

window.harsh.onLibraryShow(type => render(type));

const initialType = new URLSearchParams(window.location.search).get("type");
render(initialType === "history" ? "history" : "bookmarks");
