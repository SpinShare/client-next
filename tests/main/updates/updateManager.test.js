import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mocks = vi.hoisted(() => ({
    version: '3.45.0',
}));

vi.mock('electron', () => ({
    app: { getVersion: () => mocks.version },
}));

const { UpdateManager, parseVersion, compareVersions } = await import('../../../src/main/updates/index.js');

const NIGHTLY = { name: 'SpinShare Nightly Build 2026-11-16-180032 (v3.45.0)', tag_name: 'nightly-2026-11-16-180032', prerelease: true };
const STABLE = { name: 'SpinShare v3.35.1 (3.35.1)', tag_name: 'v3.35.1', prerelease: false };

describe('parseVersion', () => {
    it('parses plain, tag and release-name formats', () => {
        expect(parseVersion('3.45.0')).toEqual([3, 45, 0]);
        expect(parseVersion('v3.35.1')).toEqual([3, 35, 1]);
        expect(parseVersion('SpinShare v3.35.1 (3.35.1)')).toEqual([3, 35, 1]);
    });

    it('returns null for strings without a version', () => {
        expect(parseVersion('nightly-2026-11-16-180032')).toBeNull();
        expect(parseVersion(undefined)).toBeNull();
    });
});

describe('compareVersions', () => {
    it('compares numerically, not lexically', () => {
        expect(compareVersions([3, 10, 0], [3, 9, 9])).toBeGreaterThan(0);
        expect(compareVersions([3, 35, 1], [3, 45, 0])).toBeLessThan(0);
        expect(compareVersions([3, 45, 0], [3, 45, 0])).toBe(0);
    });
});

describe('UpdateManager.checkForUpdates', () => {
    let settings;
    let manager;

    function respondWith(releases) {
        global.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => releases });
    }

    beforeEach(() => {
        settings = { updateOrInsert: vi.fn() };
        manager = new UpdateManager(settings);
        vi.spyOn(console, 'log').mockImplementation(() => {});
        vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        vi.restoreAllMocks();
        delete global.fetch;
    });

    it('does not report an update on a nightly that is ahead of the latest stable release', async () => {
        mocks.version = '3.45.0';
        respondWith([NIGHTLY, STABLE]);

        expect(await manager.checkForUpdates()).toBe(false);
        expect(settings.updateOrInsert).toHaveBeenCalledWith('updateAvailable', false);
    });

    it('does not report an update when running the latest stable release', async () => {
        mocks.version = '3.35.1';
        respondWith([NIGHTLY, STABLE]);

        expect(await manager.checkForUpdates()).toBe(false);
    });

    it('reports an update when a newer stable release exists', async () => {
        mocks.version = '3.33.0';
        const done = vi.fn();
        manager.on('update-check-done', done);
        respondWith([NIGHTLY, STABLE]);

        expect(await manager.checkForUpdates()).toBe(true);
        expect(done).toHaveBeenCalledWith(true);
        expect(settings.updateOrInsert).toHaveBeenCalledWith('updateAvailable', true);
    });

    it('falls back to the release name when the tag has no version', async () => {
        mocks.version = '3.33.0';
        respondWith([{ ...STABLE, tag_name: 'release' }]);

        expect(await manager.checkForUpdates()).toBe(true);
    });

    it('ignores drafts and pre-releases', async () => {
        mocks.version = '3.35.1';
        respondWith([{ ...STABLE, tag_name: 'v9.0.0', name: 'Draft', draft: true }, { ...NIGHTLY, name: 'Nightly (v9.0.0)' }, STABLE]);

        expect(await manager.checkForUpdates()).toBe(false);
    });

    it('does not report an update when there is no stable release', async () => {
        respondWith([NIGHTLY]);

        expect(await manager.checkForUpdates()).toBe(false);
    });

    it('fails safe when GitHub is unavailable', async () => {
        global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 403 });

        expect(await manager.checkForUpdates()).toBe(false);
        expect(settings.updateOrInsert).not.toHaveBeenCalled();
    });
});
