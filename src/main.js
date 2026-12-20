import { app, BrowserWindow, ipcMain, shell, dialog, clipboard, protocol, net } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import started from 'electron-squirrel-startup';
import { SpinShareClient } from '@spinshare/api-js';
import { setupApiHandlers } from './main/api';
import * as Sentry from '@sentry/electron/main';
import { DownloadQueue } from './main/queue';
import { SettingsManager } from './main/settings';
import { AuthManager } from './main/auth';
import { LibraryManager } from './main/library';
import { URL, pathToFileURL } from 'url';
import { UpdateManager } from './main/updates';
import { translate } from './main/i18n';
import { RoomSyncClient } from './main/roomSync';
import { setupRoomSyncAutoDownload } from './main/roomSync/autoDownload';
import { getPlatformInfo, setupGamepadHandlers, wantsBigPictureWindow } from './main/gamepad';
import { relaunchOnX11IfNeeded } from './main/x11Relaunch';

const MUSIC_MIME_TYPES = {
    ogg: 'audio/ogg',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    flac: 'audio/flac',
    m4a: 'audio/mp4',
    opus: 'audio/ogg',
};
const MUSIC_MAX_FILE_SIZE = 100 * 1024 * 1024;

// Ignore EPIPE on stdout/stderr. When the app is launched from a terminal or launcher that later closes (e.g. AppImage on Linux), every console.log would otherwise throw an uncaught exception.
for (const stream of [process.stdout, process.stderr]) {
    stream?.on('error', (error) => {
        if (error.code !== 'EPIPE') throw error;
    });
}

Sentry.init({
    dsn: 'https://d1445074964dee4d6d1b2d9f1bae8a7b@o1420803.ingest.us.sentry.io/4509152324222976',
});

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
    app.quit();
}

// Serves cached library thumbnails to the renderer: spinshare-cover://thumbnail/<fileReference>
protocol.registerSchemesAsPrivileged([{ scheme: 'spinshare-cover', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

// Register the spinshare:// protocol
if (process.defaultApp) {
    if (process.argv.length >= 2) {
        app.setAsDefaultProtocolClient('spinshare', process.execPath, [path.resolve(process.argv[1])]);
    }
} else {
    app.setAsDefaultProtocolClient('spinshare');
}

const platformInfo = getPlatformInfo();
const isX11RelaunchParent = relaunchOnX11IfNeeded(platformInfo);

// Only allow a single instance of the app
const gotTheLock = !isX11RelaunchParent && app.requestSingleInstanceLock({ forceBigPicture: platformInfo.forceBigPicture, isSteamBigPicture: platformInfo.isSteamBigPicture });
let mainWindow = null;

if (isX11RelaunchParent) {
    // Waiting for X11
} else if (!gotTheLock) {
    app.quit();
} else {
    // Someone tried to run a second instance, focus our window instead
    app.on('second-instance', (event, commandLine, workingDirectory, additionalData) => {
        // Handle the protocol URL if it exists
        const deepLinkUrl = getDeepLinkUrl(commandLine);
        if (deepLinkUrl) {
            handleDeepLink(deepLinkUrl);
        }

        let platformChanged = false;
        for (const key of ['forceBigPicture', 'isSteamBigPicture']) {
            if (additionalData?.[key] && !platformInfo[key]) {
                platformInfo[key] = true;
                platformChanged = true;
            }
        }
        if (platformChanged) mainWindow?.webContents.send('gamepad-platform-change', platformInfo);

        // Focus the main window if it exists
        if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            if (platformChanged && wantsBigPictureWindow(platformInfo, settingsManager)) mainWindow.setFullScreen(true);
            mainWindow.show();
            mainWindow.focus();
        }
    });
}

const settingsManager = new SettingsManager();

// Function to extract the deep link URL from command line arguments
function getDeepLinkUrl(argv) {
    // Check for spinshare:// protocol URLs in the arguments
    const deepLinkUrl = argv.find((arg) => arg.startsWith('spinshare://'));
    return deepLinkUrl || null;
}

// Function to handle deep link navigation
function handleDeepLink(url) {
    if (!mainWindow) return;

    try {
        const parsedUrl = new URL(url);

        // Only handle spinshare:// URLs
        if (parsedUrl.protocol !== 'spinshare:') {
            console.log(`Not a spinshare:// URL: ${url}`);
            return false;
        }

        // Remove leading slash
        let pathname = parsedUrl.pathname;
        if (pathname.startsWith('/')) {
            pathname = pathname.substring(1);
        }
        const type = parsedUrl.hostname;

        switch (type) {
            default:
                console.error(`[DeepLink] Unknown deep link type: ${url} - ${type} - ${pathname}`);
                return false;
            case 'chart':
                mainWindow.webContents.send('navigate-to', `/chart/${pathname}`);
                return true;
            case 'user':
                mainWindow.webContents.send('navigate-to', `/user/${pathname}`);
                return true;
            case 'playlist':
                mainWindow.webContents.send('navigate-to', `/playlist/${pathname}`);
                return true;
        }
    } catch (error) {
        console.error(`Error handling deep link ${url}:`, error);
        return false;
    }
}

const createWindow = () => {
    const bigPictureWindow = wantsBigPictureWindow(platformInfo, settingsManager);

    mainWindow = new BrowserWindow({
        width: 1400,
        height: 850,
        minWidth: 750,
        minHeight: 600,
        icon: path.join(__dirname, '../renderer/assets/images/icon.png'),
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
        },
        backgroundColor: '#1e1f24',
        autoHideMenuBar: true,
        fullscreen: bigPictureWindow,
        show: false,
    });

    mainWindow.once('ready-to-show', () => {
        if (bigPictureWindow) mainWindow.setFullScreen(true);
        mainWindow.show();
        mainWindow.focus();
    });

    mainWindow.webContents.on('before-input-event', (event, input) => {
        if (input.type === 'keyDown' && input.key === 'F11' && !input.alt && !input.control && !input.meta && !input.shift) {
            event.preventDefault();
            mainWindow.setFullScreen(!mainWindow.isFullScreen());
        }
    });

    if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
        mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
    } else {
        mainWindow.loadFile(path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
    }

    if (process.env.NODE_ENV === 'development') {
        mainWindow.on('ready-to-show', () => {
            mainWindow.webContents.openDevTools();
        });
    }

    // Open external urls in browser
    mainWindow.webContents.on('will-navigate', (event, url) => {
        if (!url.startsWith('http://localhost') && !url.startsWith('https://localhost')) {
            event.preventDefault();
            shell.openExternal(url);
        }
    });
    // Disable middle click
    mainWindow.webContents.setWindowOpenHandler(() => {
        return { action: 'deny' };
    });

    return mainWindow;
};

// Handle protocol URLs on macOS
app.on('open-url', (event, url) => {
    event.preventDefault();

    if (url.startsWith('spinshare://')) {
        // If the app is not ready yet, wait until it is
        if (!app.isReady()) {
            app.once('ready', () => {
                handleDeepLink(url);
            });
        } else {
            handleDeepLink(url);
        }
    }
});

app.whenReady().then(() => {
    if (isX11RelaunchParent) return;
    mainWindow = createWindow();

    // Handle protocol URLs on Windows/Linux from startup
    const deepLinkUrl = getDeepLinkUrl(process.argv);
    if (deepLinkUrl) {
        handleDeepLink(deepLinkUrl);
    }

    const apiClient = new SpinShareClient({ connectApiKey: AuthManager.connectAppApiKey });
    const authManager = new AuthManager(settingsManager, apiClient);
    setupApiHandlers(apiClient);
    setupGamepadHandlers(() => mainWindow, platformInfo);

    /* Updates */
    const updateManager = new UpdateManager(settingsManager);
    updateManager.on('update-check-done', (hasNewRelease) => {
        mainWindow.webContents.send('update-check-done', hasNewRelease);
    });
    ipcMain.handle('check-for-updates', async (event) => {
        return await updateManager.checkForUpdates();
    });
    ipcMain.handle('get-app-version', (event) => {
        return `${app.getVersion()}-${process.env.NODE_ENV || 'production'}`;
    });

    /* Library */
    const library = new LibraryManager(apiClient, settingsManager);
    library.on('cache-change', () => {
        if (mainWindow?.isDestroyed()) return;
        mainWindow.webContents.send('cache-change', library.getAll());
    });
    library.on('cache-rebuild-start', () => {
        mainWindow.webContents.send('cache-rebuild-start');
    });
    library.on('cache-rebuild-progress', (status) => {
        mainWindow.webContents.send('cache-rebuild-progress', status);
    });
    library.on('cache-rebuild-done', () => {
        mainWindow.webContents.send('cache-rebuild-done');
    });
    ipcMain.handle('get-library-all', async (event) => {
        return library.getAll();
    });
    ipcMain.handle('get-library', async (event, fileReference) => {
        return library.get(fileReference);
    });
    ipcMain.handle('get-library-update-hash', async (event, fileReference) => {
        return library.getUpdateHash(fileReference);
    });
    ipcMain.handle('get-library-remote-update-hashes', async (event) => {
        return await library.getRemoteUpdateHashes();
    });
    ipcMain.handle('get-library-thumbnail', async (event, fileReference) => {
        return await library.getThumbnailAsBase64(fileReference);
    });
    ipcMain.handle('rebuild-library', async (event) => {
        await library.rebuild();
    });
    protocol.handle('spinshare-cover', async (request) => {
        const fileReference = decodeURIComponent(new URL(request.url).pathname.slice(1));
        const thumbnailPath = library.getThumbnailPath(fileReference);
        if (!thumbnailPath) {
            return new Response(null, { status: 404 });
        }
        try {
            return await net.fetch(pathToFileURL(thumbnailPath).toString());
        } catch {
            return new Response(null, { status: 404 });
        }
    });
    app.on('before-quit', () => {
        library.saveSync();
    });

    // Pick up charts added or removed outside the app while it was closed
    library.sync();

    /* Queue */
    const downloadQueue = new DownloadQueue(apiClient, settingsManager, library, app.getPath('temp'));
    downloadQueue.on('queue-change', (queueItems) => {
        mainWindow.webContents.send('queue-change', queueItems);
    });
    downloadQueue.on('queue-count-change', (queueCount) => {
        mainWindow.webContents.send('queue-count-change', queueCount);
    });
    downloadQueue.on('item-change', (queueItem) => {
        mainWindow.webContents.send('item-change', queueItem);
    });
    downloadQueue.on('item-add', (queueItem) => {
        mainWindow.webContents.send('item-add', queueItem);
    });
    downloadQueue.on('queue-done', () => {
        mainWindow.webContents.send('queue-done');
    });
    ipcMain.handle('add-queue-item', async (event, item) => {
        return downloadQueue.addItem(item);
    });
    ipcMain.handle('remove-queue-item', async (event, itemId) => {
        return downloadQueue.removeItem(itemId);
    });
    ipcMain.handle('get-queue-items', async (event) => {
        return downloadQueue.items;
    });
    ipcMain.handle('get-queue-count', async (event) => {
        return downloadQueue.pendingItemsCount();
    });
    ipcMain.handle('clear-queue-done', async (event) => {
        return downloadQueue.clearDone();
    });
    ipcMain.handle('queue-restart-failed', async (event) => {
        return downloadQueue.restartFailed();
    });

    /* Room Sync */
    const roomSync = new RoomSyncClient(settingsManager);
    const roomSyncAutoDownload = setupRoomSyncAutoDownload(roomSync, settingsManager, library, downloadQueue, apiClient);
    roomSync.on('status-change', (status) => {
        mainWindow.webContents.send('room-sync-status-change', status);
    });
    roomSync.on('room-change', (room) => {
        mainWindow.webContents.send('room-sync-room-change', room);
    });
    roomSync.on('track-change', (track) => {
        mainWindow.webContents.send('room-sync-track-change', track);
    });
    ipcMain.handle('room-sync-get-status', (event) => {
        return roomSync.status;
    });
    ipcMain.handle('room-sync-get-room', (event) => {
        return roomSync.room;
    });
    ipcMain.handle('room-sync-get-track', (event) => {
        return roomSync.track;
    });
    ipcMain.handle('room-sync-reconnect', (event) => {
        roomSync.reconnect();
    });
    roomSync.applySettings();

    /* External */
    ipcMain.handle('open-url', async (event, url) => {
        try {
            await shell.openExternal(url);
            return { success: true };
        } catch (error) {
            console.error('Error opening URL:', error);
            return { success: false, error: error.message };
        }
    });
    ipcMain.handle('open-folder', async (event, folderPath) => {
        try {
            await shell.openPath(folderPath);
            return { success: true };
        } catch (error) {
            console.error('Error opening folder:', error);
            return { success: false, error: error.message };
        }
    });
    ipcMain.handle('folder-exists', async (event, folderPath) => {
        try {
            return fs.existsSync(folderPath) && fs.statSync(folderPath).isDirectory();
        } catch (error) {
            console.error('Error checking folder existence:', error);
            return false;
        }
    });
    ipcMain.handle('show-dialog', async (event, options) => {
        await dialog.showMessageBox(mainWindow, options);
    });
    ipcMain.handle('select-folder', async (event, folderPath) => {
        try {
            const selectedFolderPath = await dialog.showOpenDialog({
                properties: ['openDirectory'],
                defaultPath: folderPath || app.getPath('home'),
                title: translate(settingsManager, 'dialogs.selectFolder.title'),
                message: translate(settingsManager, 'dialogs.selectFolder.message'),
                buttonLabel: translate(settingsManager, 'dialogs.selectFolder.button'),
            });
            return selectedFolderPath.filePaths[0] || null;
        } catch (error) {
            console.error('Error selecting folder:', error);
            return null;
        }
    });
    ipcMain.handle('select-music-file', async (event, filePath) => {
        try {
            const selectedFile = await dialog.showOpenDialog({
                properties: ['openFile'],
                defaultPath: filePath || app.getPath('music'),
                title: translate(settingsManager, 'dialogs.selectMusicFile.title'),
                buttonLabel: translate(settingsManager, 'dialogs.selectMusicFile.button'),
                filters: [{ name: translate(settingsManager, 'dialogs.selectMusicFile.filter'), extensions: Object.keys(MUSIC_MIME_TYPES) }],
            });
            return selectedFile.filePaths[0] || null;
        } catch (error) {
            console.error('Error selecting music file:', error);
            return null;
        }
    });
    // Only ever reads the custom music path stored in the settings, never an arbitrary path from the renderer
    ipcMain.handle('get-custom-music', async () => {
        const musicPath = settingsManager.get('musicCustomPath');
        const extension = path
            .extname(musicPath || '')
            .slice(1)
            .toLowerCase();
        const mimeType = MUSIC_MIME_TYPES[extension];
        if (!musicPath || !mimeType) return null;

        try {
            const stats = await fs.promises.stat(musicPath);
            if (!stats.isFile() || stats.size > MUSIC_MAX_FILE_SIZE) {
                console.error(`[Music] Custom music is not a file or larger than ${MUSIC_MAX_FILE_SIZE} bytes: ${musicPath}`);
                return null;
            }
            return { data: await fs.promises.readFile(musicPath), mimeType };
        } catch (error) {
            console.error('[Music] Error reading custom music:', error);
            return null;
        }
    });
    ipcMain.handle('open-dev-tools', (event) => {
        if (!settingsManager.get('showExperimentalSettings')) return;
        mainWindow.webContents.openDevTools();
    });
    ipcMain.handle('copy-text', async (event, text) => {
        try {
            await clipboard.writeText(text);
        } catch (error) {
            console.error('Error copying text:', error);
        }
    });
    app.on('browser-window-focus', (event) => {
        mainWindow.webContents.send('window-focused');
    });
    app.on('browser-window-blur', (event) => {
        mainWindow.webContents.send('window-blurred');
    });

    /* SettingsManager */
    ipcMain.handle('get-settings-all', (event) => {
        return settingsManager.settings;
    });
    ipcMain.handle('get-settings', (event, key) => {
        return settingsManager.get(key);
    });
    ipcMain.handle('set-settings', (event, key, value) => {
        return settingsManager.updateOrInsert(key, value);
    });
    ipcMain.handle('reset-settings-all', (event) => {
        return settingsManager.resetAll();
    });
    ipcMain.handle('reset-settings', (event, key) => {
        return settingsManager.reset(key);
    });
    ipcMain.handle('save-settings-all', (event, settings) => {
        settingsManager.settings = settings;
        settingsManager.save();
        roomSync.applySettings();
        roomSyncAutoDownload.check();
        if (wantsBigPictureWindow(platformInfo, settingsManager) && !mainWindow.isFullScreen()) mainWindow.setFullScreen(true);
    });
    ipcMain.handle('load-settings', (event) => {
        return settingsManager.load();
    });
    ipcMain.handle('get-default-customs-path', (event) => {
        return SettingsManager.getDefaultCustomsPath();
    });

    /* Auth */
    ipcMain.handle('connect-validate-token', async (event) => {
        return await authManager.validateToken();
    });
    ipcMain.handle('connect-login', async (event, connectCode) => {
        return await authManager.login(connectCode);
    });
    ipcMain.handle('connect-logout', async (event) => {
        return authManager.logout();
    });
    ipcMain.handle('connect-get-profile', async (event) => {
        return await authManager.getProfile();
    });
    ipcMain.handle('connect-get-playlists', async (event) => {
        return await authManager.getPlaylists();
    });
    ipcMain.handle('connect-get-notifications', async (event) => {
        return await authManager.getNotifications();
    });
    ipcMain.handle('connect-clear-notification', async (event, notificationId) => {
        return await authManager.clearNotification(notificationId);
    });
    ipcMain.handle('connect-clear-all-notifications', async (event) => {
        return await authManager.clearAllNotifications();
    });
    ipcMain.handle('connect-get-review', async (event, chartId) => {
        return await authManager.getReview(chartId);
    });
    ipcMain.handle('connect-add-review', async (event, chartId, recommended, comment) => {
        return await authManager.addReview(chartId, recommended, comment);
    });
    ipcMain.handle('connect-remove-review', async (event, chartId) => {
        return await authManager.removeReview(chartId);
    });
    ipcMain.handle('connect-is-logged-in', (event) => {
        return authManager.isLoggedIn;
    });

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
