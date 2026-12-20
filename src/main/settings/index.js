import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { homedir } from 'node:os';

export class SettingsManager {
    constructor() {
        this.defaults = {
            updateAvailable: false,
            setupCompleted: false,
            theme: 'dark',
            language: 'en',
            downloadNotifications: false,
            openDownloadsSidebar: false,
            connectToken: false,
            showExplicit: false,
            sfxEnabled: true,
            musicEnabled: true,
            musicTrack: '3.0',
            musicCustomPath: '',
            hideQueueDoneCheckmark: false,
            pathCustoms: SettingsManager.getDefaultCustomsPath(),
            pathGame: '',
            musicVolume: 0.5,
            sfxVolume: 1,
            previewVolume: 0.5,
            libraryHashCacheHours: 168,
            showExperimentalSettings: false,
            roomSyncEnabled: false,
            roomSyncHost: 'localhost:6767',
            roomSyncAutoDownload: true,
            roomSyncAutoUpdate: true,
            gamepadUi: 'auto',
        };
        this.settings = { ...this.defaults };

        this.settingsPath = path.join(app.getPath('userData'), 'SpinShare', 'settings.json');
        if (!fs.existsSync(this.settingsPath)) {
            fs.mkdirSync(path.dirname(this.settingsPath), { recursive: true });
            this.save();
        }

        this.load();
    }

    updateOrInsert(key, value) {
        this.settings[key] = value;
        this.save();
    }

    get(key) {
        return this.settings[key] !== undefined ? this.settings[key] : this.defaults[key];
    }

    delete(key) {
        delete this.settings[key];
    }

    reset(key) {
        this.settings[key] = this.defaults[key];
    }

    resetAll() {
        console.log(`[SettingsManager] Resetting settings`);
        this.settings = { ...this.defaults };
    }

    save() {
        console.log(`[SettingsManager] Saving settings`);
        fs.writeFileSync(this.settingsPath, JSON.stringify(this.settings), 'utf-8');
    }

    load() {
        console.log(`[SettingsManager] Loading settings from: ${this.settingsPath}`);
        let loadedSettings;
        try {
            loadedSettings = JSON.parse(fs.readFileSync(this.settingsPath, 'utf-8'));
            if (typeof loadedSettings !== 'object' || loadedSettings === null || Array.isArray(loadedSettings)) {
                throw new Error('Settings are not an object');
            }
        } catch (e) {
            // Failsafe if the settings file is corrupted (e.g. app closed while saving)
            console.error(`[SettingsManager] Failed to load settings, falling back to defaults: ${e.message}`);
            loadedSettings = {};
        }
        this.settings = { ...this.defaults, ...loadedSettings };
    }

    static getSystem() {
        return process.platform;
    }

    static getDefaultCustomsPath() {
        const system = this.getSystem();

        if (system === 'win32') {
            return path.join(app.getPath('userData'), '../..', 'LocalLow', 'Super Spin Digital', 'Spin Rhythm XD', 'Custom');
        }
        if (system === 'darwin') {
            return path.join(app.getPath('appData'), 'Super Spin Digital', 'Spin Rhythm XD', 'Custom');
        }
        if (system === 'linux') {
            return SettingsManager.getLinuxCustomsPath(homedir());
        }
    }

    static getLinuxCustomsPath(linuxHomedir) {
        const nativeFolder = (steamHome) => path.join(steamHome, '.config', 'unity3d', 'Super Spin Digital', 'Spin Rhythm XD', 'Custom');
        const protonFolder = (steamHome) => path.join(steamHome, '.local', 'share', 'Steam', 'steamapps', 'compatdata', '1058830', 'pfx', 'drive_c', 'users', 'steamuser', 'AppData', 'LocalLow', 'Super Spin Digital', 'Spin Rhythm XD', 'Custom');
        // The Steam Flatpak uses this folder as its home directory
        const flatpakSteamHome = path.join(linuxHomedir, '.var', 'app', 'com.valvesoftware.Steam');

        const candidates = [nativeFolder(linuxHomedir), protonFolder(linuxHomedir), nativeFolder(flatpakSteamHome), protonFolder(flatpakSteamHome)];
        return candidates.find((folder) => fs.existsSync(folder)) ?? protonFolder(linuxHomedir);
    }
}
