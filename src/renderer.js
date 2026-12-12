const tabsContainer = document.getElementById("tabs");
const address = document.getElementById("address");

let activeTabId = null;
let currentTabs = [];

function renderTabs(tabs) {
    currentTabs = tabs;

    const modeIndicator = document.getElementById("modeIndicator");
    const activeTab = tabs.find(tab => tab.active);

    if (modeIndicator) {
        const isIncognito = activeTab?.incognito === true;
        modeIndicator.textContent = isIncognito
            ? "INCOGNITO MODE ON"
            : "NORMAL MODE";
        modeIndicator.classList.toggle("private-mode", isIncognito);
        modeIndicator.classList.toggle("normal-mode", !isIncognito);
    }

    tabsContainer.innerHTML = "";

    tabs.forEach(tab => {
        const element = document.createElement("div");
        element.className = "tab" + (tab.active ? " active" : "");

        const title = document.createElement("span");
        title.className = "tab-title";
        title.textContent = tab.title || "New Tab";

        if (tab.incognito) {
            const badge = document.createElement("span");
            badge.className = "private-indicator";
            badge.textContent = "◉";
            badge.title = "Private tab";
            element.appendChild(badge);
        }

        const close = document.createElement("button");
        close.className = "close-tab";
        close.textContent = "×";
        close.title = "Close tab";

        close.addEventListener("click", event => {
            event.stopPropagation();
            window.harsh.closeTab(tab.id);
        });

        element.append(title, close);

        element.addEventListener("click", () => {
            window.harsh.switchTab(tab.id);
        });

        tabsContainer.appendChild(element);
    });
}

function updatePage(page) {
    activeTabId = page.id;
    address.value = page.url || "";
}

function navigate() {
    const value = address.value.trim();
    if (value) window.harsh.navigate(value);
}

document.getElementById("newTab").addEventListener("click", () => {
    window.harsh.newTab();
});

document.getElementById("incognitoTab").addEventListener("click", () => {
    window.harsh.newIncognitoTab();
});

document.getElementById("go").addEventListener("click", navigate);

address.addEventListener("keydown", event => {
    if (event.key === "Enter") navigate();
});

document.getElementById("back").addEventListener("click", () => {
    window.harsh.back();
});

document.getElementById("forward").addEventListener("click", () => {
    window.harsh.forward();
});

document.getElementById("reload").addEventListener("click", () => {
    window.harsh.reload();
});

document.getElementById("home").addEventListener("click", () => {
    window.harsh.home();
});

document.getElementById("bookmark").addEventListener("click", async () => {
    const result = await window.harsh.addBookmark();
    alert(result.message);
});

document.getElementById("bookmarks").addEventListener("click", () => {
    window.harsh.openLibrary("bookmarks");
});

document.getElementById("history").addEventListener("click", () => {
    window.harsh.openLibrary("history");
});

document.getElementById("menu").addEventListener("click", () => {
    alert("More browser features are coming in future updates!");
});

window.harsh.onTabsChanged(renderTabs);
window.harsh.onPageChanged(updatePage);

window.harsh.getTabs().then(renderTabs);

document.getElementById("downloads").addEventListener("click", () => {
    window.harsh.openLibrary("downloads");
});
