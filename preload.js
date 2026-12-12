const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("harsh", {
    newTab: () => ipcRenderer.invoke("tab:new"),
    newIncognitoTab: () => ipcRenderer.invoke("tab:new-incognito"),
    closeTab: id => ipcRenderer.invoke("tab:close", id),
    switchTab: id => ipcRenderer.invoke("tab:switch", id),

    navigate: url => ipcRenderer.invoke("browser:navigate", url),
    back: () => ipcRenderer.invoke("browser:back"),
    forward: () => ipcRenderer.invoke("browser:forward"),
    reload: () => ipcRenderer.invoke("browser:reload"),
    home: () => ipcRenderer.invoke("browser:home"),
    getTabs: () => ipcRenderer.invoke("tab:list"),

    addBookmark: () => ipcRenderer.invoke("bookmark:add"),
    getBookmarks: () => ipcRenderer.invoke("bookmark:list"),
    removeBookmark: url => ipcRenderer.invoke("bookmark:remove", url),

    getHistory: () => ipcRenderer.invoke("history:list"),
    clearHistory: () => ipcRenderer.invoke("history:clear"),

    getDownloads: () => ipcRenderer.invoke("downloads:list"),
    openDownload: id => ipcRenderer.invoke("downloads:open", id),
    revealDownload: id => ipcRenderer.invoke("downloads:reveal", id),

    openLibrary: type => ipcRenderer.invoke("library:open", type),
    openLibraryURL: url => ipcRenderer.invoke("library:navigate", url),

    onTabsChanged: callback =>
        ipcRenderer.on("tabs:changed", (_, tabs) => callback(tabs)),

    onPageChanged: callback =>
        ipcRenderer.on("page:changed", (_, page) => callback(page)),

    onLibraryShow: callback =>
        ipcRenderer.on("library:show", (_, type) => callback(type)),

    onDownloadsChanged: callback =>
        ipcRenderer.on("downloads:changed", () => callback())
});
