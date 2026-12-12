const {
    app,
    BrowserWindow,
    WebContentsView,
    ipcMain,
    session
} = require("electron");

const path = require("path");

let win;
let tabs = [];
let activeTabId = null;
let nextTabId = 1;

const UI_HEIGHT = 112;

function getActiveTab() {
    return tabs.find(tab => tab.id === activeTabId);
}

function sendTabs() {
    if (!win || win.isDestroyed()) return;

    win.webContents.send(
        "tabs:changed",
        tabs.map(tab => ({
            id: tab.id,
            title: tab.title,
            url: tab.url,
            incognito: tab.incognito,
            active: tab.id === activeTabId
        }))
    );
}

function updatePage(tab) {
    if (!win || win.isDestroyed()) return;

    if (tab.id === activeTabId) {
        win.webContents.send("page:changed", {
            id: tab.id,
            title: tab.title,
            url: tab.url,
            loading: tab.view.webContents.isLoading()
        });
    }

    sendTabs();
}

function resizeViews() {
    if (!win) return;

    const { width, height } = win.getContentBounds();

    for (const tab of tabs) {
        tab.view.setBounds({
            x: 0,
            y: UI_HEIGHT,
            width,
            height: Math.max(0, height - UI_HEIGHT)
        });
    }
}

function validWebURL(value) {
    try {
        const url = new URL(value);
        return ["http:", "https:"].includes(url.protocol);
    } catch {
        return false;
    }
}

function normalizeURL(input) {
    const value = String(input || "").trim();

    if (!value) return null;

    if (validWebURL(value)) return value;

    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/.*)?$/i.test(value)) {
        return "https://" + value;
    }

    return "https://www.google.com/search?q=" +
        encodeURIComponent(value);
}

function navigateTab(tab, input) {
    const url = normalizeURL(input);

    if (!url) return;

    tab.view.webContents.loadURL(url).catch(error => {
        console.error("Navigation failed:", error.message);
    });
}

function createTab(url = "home", incognito = false) {
    const id = nextTabId++;

    const view = new WebContentsView({
        webPreferences: {
            partition: incognito ? `harsh-incognito-${id}` : "persist:harshbrowser",
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true,
            webSecurity: true
        }
    });

    const tab = {
        id,
        view,
        title: incognito ? "Incognito Tab" : "New Tab",
        url,
        incognito
    };

    if (incognito) {
        view.webContents.session.setPermissionRequestHandler(
            (webContents, permission, callback) => callback(false)
        );
    }

    tabs.push(tab);

    const contents = view.webContents;

    contents.setWindowOpenHandler(({ url }) => {
        if (validWebURL(url)) {
            createTab(url, tab.incognito);
        }
        return { action: "deny" };
    });

    contents.on("will-navigate", (event, url) => {
        if (!validWebURL(url)) event.preventDefault();
    });

    contents.on("page-title-updated", (_, title) => {
        tab.title = title || "New Tab";
        updatePage(tab);
    });

    contents.on("did-navigate", (_, url) => {
        tab.url = url;
        updatePage(tab);
    });

    contents.on("did-navigate-in-page", (_, url) => {
        tab.url = url;
        updatePage(tab);
    });

    contents.on("did-start-loading", () => updatePage(tab));
    contents.on("did-stop-loading", () => updatePage(tab));

    contents.on("destroyed", () => {
        tabs = tabs.filter(item => item.id !== id);

        if (activeTabId === id) {
            activeTabId = null;
            if (tabs.length) switchTab(tabs[0].id);
        }

        sendTabs();
    });

    switchTab(id);
    if (url === "home") {
        tab.view.webContents.loadFile(
            path.join(__dirname, "src", "home.html")
        );
    } else {
        navigateTab(tab, url);
    }

    return id;
}

function switchTab(id) {
    const tab = tabs.find(item => item.id === id);

    if (!tab || !win) return false;

    const previous = getActiveTab();

    if (previous && previous.id !== id) {
        win.contentView.removeChildView(previous.view);
    }

    activeTabId = id;
    win.contentView.addChildView(tab.view);

    resizeViews();
    updatePage(tab);
    tab.view.webContents.focus();

    return true;
}

function closeTab(id) {
    const index = tabs.findIndex(tab => tab.id === id);

    if (index === -1) return;

    const tab = tabs[index];
    const wasActive = activeTabId === id;

    if (wasActive) {
        win.contentView.removeChildView(tab.view);
        activeTabId = null;
    }

    tabs.splice(index, 1);
    const privateSession = tab.incognito
        ? tab.view.webContents.session
        : null;

    tab.view.webContents.close();

    if (privateSession) {
        privateSession.clearStorageData().catch(console.error);
        privateSession.clearCache().catch(console.error);
    }

    if (tabs.length === 0) {
        createTab();
    } else if (wasActive) {
        switchTab(tabs[Math.min(index, tabs.length - 1)].id);
    }

    sendTabs();
}

function createWindow() {
    win = new BrowserWindow({
        width: 1450,
        height: 950,
        minWidth: 950,
        minHeight: 650,
        title: "Harsh Browser",
        backgroundColor: "#0b1020",
        webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true
        }
    });

    win.loadFile(path.join(__dirname, "src", "index.html"));

    win.webContents.on("did-finish-load", () => {
        createTab();
    });

    win.on("resize", resizeViews);

    win.on("closed", () => {
        win = null;
        tabs = [];
        activeTabId = null;
    });
}

ipcMain.handle("tab:new", () => createTab());

ipcMain.handle("tab:new-incognito", () =>
    createTab("home", true)
);

ipcMain.handle("tab:close", (_, id) => closeTab(id));

ipcMain.handle("tab:switch", (_, id) => switchTab(id));

ipcMain.handle("tab:list", () => tabs.map(tab => ({
    id: tab.id,
    title: tab.title,
    url: tab.url,
    active: tab.id === activeTabId
})));

ipcMain.handle("browser:navigate", (_, input) => {
    const tab = getActiveTab();
    if (tab) navigateTab(tab, input);
});

ipcMain.handle("browser:back", () => {
    const contents = getActiveTab()?.view.webContents;
    if (contents?.navigationHistory.canGoBack()) {
        contents.navigationHistory.goBack();
    }
});

ipcMain.handle("browser:forward", () => {
    const contents = getActiveTab()?.view.webContents;
    if (contents?.navigationHistory.canGoForward()) {
        contents.navigationHistory.goForward();
    }
});

ipcMain.handle("browser:reload", () => {
    getActiveTab()?.view.webContents.reload();
});

ipcMain.handle("browser:home", () => {
    const tab = getActiveTab();
    if (tab) {
        tab.view.webContents.loadFile(
            path.join(__dirname, "src", "home.html")
        );
    }
});

app.whenReady().then(() => {
    session.fromPartition("persist:harshbrowser")
        .setPermissionRequestHandler((webContents, permission, callback) => {
            const allowed = ["media", "geolocation"].includes(permission);
            callback(allowed);
        });

    createWindow();
});

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
});
