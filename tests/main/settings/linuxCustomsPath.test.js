import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

vi.mock('electron', () => ({
    app: { getPath: () => os.tmpdir() },
}));

const { SettingsManager } = await import('../../../src/main/settings/index.js');

const GAME_FOLDER = ['Super Spin Digital', 'Spin Rhythm XD', 'Custom'];
const native = (home) => path.join(home, '.config', 'unity3d', ...GAME_FOLDER);
const proton = (home) => path.join(home, '.local', 'share', 'Steam', 'steamapps', 'compatdata', '1058830', 'pfx', 'drive_c', 'users', 'steamuser', 'AppData', 'LocalLow', ...GAME_FOLDER);
const flatpakSteam = (home) => path.join(home, '.var', 'app', 'com.valvesoftware.Steam');

describe('SettingsManager.getLinuxCustomsPath', () => {
    let home;

    beforeEach(() => {
        home = fs.mkdtempSync(path.join(os.tmpdir(), 'spinshare-home-'));
    });

    afterEach(() => {
        fs.rmSync(home, { recursive: true, force: true });
    });

    const create = (folder) => fs.mkdirSync(folder, { recursive: true });

    it('defaults to the Proton folder of a native Steam install when nothing exists', () => {
        expect(SettingsManager.getLinuxCustomsPath(home)).toBe(proton(home));
    });

    it('prefers the native Linux game folder', () => {
        create(native(home));
        create(proton(home));
        create(proton(flatpakSteam(home)));

        expect(SettingsManager.getLinuxCustomsPath(home)).toBe(native(home));
    });

    it('prefers native Steam over Flatpak Steam', () => {
        create(proton(home));
        create(proton(flatpakSteam(home)));

        expect(SettingsManager.getLinuxCustomsPath(home)).toBe(proton(home));
    });

    it('finds the Proton folder of a Flatpak Steam install', () => {
        create(proton(flatpakSteam(home)));

        expect(SettingsManager.getLinuxCustomsPath(home)).toBe(proton(flatpakSteam(home)));
    });

    it('finds the native game folder of a Flatpak Steam install', () => {
        create(native(flatpakSteam(home)));

        expect(SettingsManager.getLinuxCustomsPath(home)).toBe(native(flatpakSteam(home)));
    });
});
