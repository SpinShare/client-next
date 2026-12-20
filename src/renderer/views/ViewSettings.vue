<template>
    <LayoutBase>
        <section class="page-settings">
            <SettingsSection :label="$t('settings.general.header')">
                <SettingsItem
                    label="SpinShare Client Next"
                    :description="$t('settings.general.version', { version: appVersion })"
                >
                    <button
                        class="button"
                        @click="handleUpdate"
                        v-if="!updateAvailable"
                        v-interactable
                    >
                        <Remixicon icon="refresh" />
                        <span>{{ $t('settings.general.checkForUpdates') }}</span>
                    </button>
                    <button
                        class="button brand"
                        @click="handleGetUpdate"
                        v-if="updateAvailable"
                        v-interactable
                    >
                        <Remixicon icon="refresh" />
                        <span>{{ $t('settings.general.getUpdate') }}</span>
                    </button>
                </SettingsItem>
                <SettingsItem :label="$t('settings.general.theme.label')">
                    <select
                        class="select"
                        v-model="settings.theme"
                        @change="handleSave"
                        v-interactable
                    >
                        <option value="dark">{{ $t('settings.general.theme.dark') }}</option>
                        <option value="light">{{ $t('settings.general.theme.light') }}</option>
                    </select>
                </SettingsItem>
                <SettingsItem
                    :label="$t('settings.general.language.label')"
                    :description="$t('settings.general.language.description')"
                >
                    <select
                        class="select"
                        v-model="settings.language"
                        @change="handleSave"
                        v-interactable
                    >
                        <option value="en">English</option>
                        <option value="de">German</option>
                        <option value="fr">French</option>
                        <option value="es">Spanish</option>
                        <option value="nl">Dutch</option>
                        <option value="ru">Russian</option>
                        <option value="zh">Chinese</option>
                        <option value="it">Italian</option>
                        <option value="ja">Japanese</option>
                        <option value="ko">Korean</option>
                        <option value="pt">Portuguese</option>
                        <option value="speen">SPEEN</option>
                    </select>
                </SettingsItem>
            </SettingsSection>

            <SettingsSection :label="$t('settings.interface.header')">
                <SettingsItem
                    :label="$t('settings.interface.showExplicit.label')"
                    :description="$t('settings.interface.showExplicit.description')"
                >
                    <Switch
                        v-model="settings.showExplicit"
                        @change="handleSave"
                    />
                </SettingsItem>
                <SettingsItem
                    :label="$t('settings.interface.downloadNotifications.label')"
                    :description="$t('settings.interface.downloadNotifications.description')"
                >
                    <Switch
                        v-model="settings.downloadNotifications"
                        @change="handleSave"
                    />
                </SettingsItem>
                <SettingsItem
                    :label="$t('settings.interface.openDownloadQueue.label')"
                    :description="$t('settings.interface.openDownloadQueue.description')"
                >
                    <Switch
                        v-model="settings.openDownloadsSidebar"
                        @change="handleSave"
                    />
                </SettingsItem>
                <SettingsItem
                    :label="$t('settings.interface.hideQueueDoneCheckmark.label')"
                    :description="$t('settings.interface.hideQueueDoneCheckmark.description')"
                >
                    <Switch
                        v-model="settings.hideQueueDoneCheckmark"
                        @change="handleSave"
                    />
                </SettingsItem>
                <SettingsItem
                    :label="$t('settings.interface.sfxEnabled.label')"
                    :description="$t('settings.interface.sfxEnabled.description')"
                >
                    <Switch
                        v-model="settings.sfxEnabled"
                        @change="handleSave"
                    />
                </SettingsItem>
                <SettingsItem
                    :label="$t('settings.interface.musicEnabled.label')"
                    :description="$t('settings.interface.musicEnabled.description')"
                >
                    <Switch
                        v-model="settings.musicEnabled"
                        @change="handleSave"
                    />
                </SettingsItem>
                <SettingsItem
                    :label="$t('settings.interface.musicTrack.label')"
                    :description="settings.musicTrack === '3.0' ? `${$t('settings.interface.musicTrack.description')} (${$t('settings.interface.musicEnabled.credit', { artist: 'MintoDog' })})` : $t('settings.interface.musicTrack.description')"
                >
                    <select
                        class="select"
                        v-model="settings.musicTrack"
                        @change="handleSave"
                        v-interactable
                    >
                        <option value="3.0">{{ $t('settings.interface.musicTrack.current') }}</option>
                        <option value="classic">{{ $t('settings.interface.musicTrack.classic') }}</option>
                        <option value="custom">{{ $t('settings.interface.musicTrack.custom') }}</option>
                    </select>
                </SettingsItem>
                <SettingsItem
                    v-if="settings.musicTrack === 'custom'"
                    :label="$t('settings.interface.musicCustomPath.label')"
                    :description="$t('settings.interface.musicCustomPath.description')"
                    :error="settings.musicCustomPath ? null : $t('settings.interface.musicCustomPath.noFile')"
                >
                    <input
                        class="input"
                        type="text"
                        readonly
                        :placeholder="$t('settings.interface.musicCustomPath.placeholder')"
                        :value="settings.musicCustomPath"
                    />
                    <button
                        class="button"
                        @click="handleMusicFileSelect"
                        v-interactable
                    >
                        <Remixicon icon="folder-music" />
                        <span>{{ $t('settings.interface.musicCustomPath.select') }}</span>
                    </button>
                </SettingsItem>
                <SettingsItem
                    :label="$t('settings.interface.musicVolume.label')"
                    :description="$t('settings.interface.musicVolume.description')"
                >
                    <input
                        v-interactable
                        class="input"
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        v-model="settings.musicVolume"
                        @change="handleSave"
                    />
                </SettingsItem>
                <SettingsItem
                    :label="$t('settings.interface.sfxVolume.label')"
                    :description="$t('settings.interface.sfxVolume.description')"
                >
                    <input
                        v-interactable
                        class="input"
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        v-model="settings.sfxVolume"
                        @change="handleSave"
                    />
                </SettingsItem>
                <SettingsItem
                    :label="$t('settings.interface.previewVolume.label')"
                    :description="$t('settings.interface.previewVolume.description')"
                >
                    <input
                        v-interactable
                        class="input"
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        v-model="settings.previewVolume"
                        @change="handleSave"
                    />
                </SettingsItem>
            </SettingsSection>

            <SettingsSection
                :label="$t('settings.account.header')"
                v-if="isLoggedIn"
            >
                <SettingsItem
                    :label="$t('settings.account.logout.label')"
                    :description="$t('settings.account.logout.description')"
                >
                    <button
                        class="button"
                        @click="handleLogout"
                        v-interactable
                    >
                        <Remixicon icon="door-open" />
                        <span>{{ $t('settings.account.logout.logout') }}</span>
                    </button>
                </SettingsItem>
            </SettingsSection>

            <SettingsSection :label="$t('settings.game.header')">
                <SettingsItem
                    :label="$t('settings.game.pathCustoms.label')"
                    :description="$t('settings.game.pathCustoms.description')"
                    :error="customsPathIsValid ? null : $t('settings.game.pathCustoms.notAFolder')"
                >
                    <input
                        v-interactable
                        class="input"
                        type="text"
                        :placeholder="$t('settings.game.pathCustoms.placeholder')"
                        v-model="settings.pathCustoms"
                        @change="handleSave"
                    />
                    <button
                        class="button"
                        @click="handleCustomsSelect"
                        v-interactable
                    >
                        <Remixicon icon="folder-open" />
                        <span>{{ $t('settings.game.pathCustoms.select') }}</span>
                    </button>
                    <button
                        class="button"
                        @click="handleCustomsDetect"
                        v-interactable
                    >
                        <Remixicon icon="brain" />
                        <span>{{ $t('settings.game.pathCustoms.detect') }}</span>
                    </button>
                </SettingsItem>
                <SettingsItem
                    :label="$t('settings.game.libraryHashCache.label')"
                    :description="$t('settings.game.libraryHashCache.description')"
                >
                    <select
                        class="select"
                        v-model.number="settings.libraryHashCacheHours"
                        @change="handleSave"
                        v-interactable
                    >
                        <option :value="4">{{ $t('settings.game.libraryHashCache.hours4') }}</option>
                        <option :value="12">{{ $t('settings.game.libraryHashCache.hours12') }}</option>
                        <option :value="24">{{ $t('settings.game.libraryHashCache.day1') }}</option>
                        <option :value="72">{{ $t('settings.game.libraryHashCache.days3') }}</option>
                        <option :value="168">{{ $t('settings.game.libraryHashCache.days7') }}</option>
                    </select>
                </SettingsItem>
            </SettingsSection>

            <SettingsSection :label="$t('settings.roomSync.header')">
                <SettingsItem
                    :label="$t('settings.roomSync.enabled.label')"
                    :description="$t('settings.roomSync.enabled.description')"
                >
                    <Switch
                        v-model="settings.roomSyncEnabled"
                        @change="handleSave"
                    />
                </SettingsItem>
                <SettingsItem
                    :label="$t('settings.roomSync.host.label')"
                    :description="$t('settings.roomSync.host.description')"
                    :error="roomSyncHostIsValid ? null : $t('settings.roomSync.host.invalid')"
                >
                    <input
                        v-interactable
                        class="input"
                        type="text"
                        :placeholder="$t('settings.roomSync.host.placeholder')"
                        :disabled="!settings.roomSyncEnabled"
                        v-model.trim="settings.roomSyncHost"
                        @change="handleSave"
                    />
                </SettingsItem>
                <SettingsItem
                    :label="$t('settings.roomSync.autoDownload.label')"
                    :description="$t('settings.roomSync.autoDownload.description')"
                >
                    <Switch
                        v-model="settings.roomSyncAutoDownload"
                        :disabled="!settings.roomSyncEnabled"
                        @change="handleSave"
                    />
                </SettingsItem>
                <SettingsItem
                    :label="$t('settings.roomSync.autoUpdate.label')"
                    :description="$t('settings.roomSync.autoUpdate.description')"
                >
                    <Switch
                        v-model="settings.roomSyncAutoUpdate"
                        :disabled="!settings.roomSyncEnabled"
                        @change="handleSave"
                    />
                </SettingsItem>
            </SettingsSection>

            <SettingsSection
                :label="$t('settings.experimental.header')"
                v-if="settings.showExperimentalSettings"
            >
                <SettingsItem
                    :label="$t('settings.gamepad.mode.label')"
                    :description="$t('settings.gamepad.mode.description')"
                >
                    <select
                        class="select"
                        v-model="settings.gamepadUi"
                        @change="handleSave"
                        v-interactable
                    >
                        <option value="auto">{{ $t('settings.gamepad.mode.auto') }}</option>
                        <option value="on">{{ $t('settings.gamepad.mode.on') }}</option>
                        <option value="off">{{ $t('settings.gamepad.mode.off') }}</option>
                    </select>
                </SettingsItem>
                <SettingsItem
                    :label="$t('settings.gamepad.diagnostics.label')"
                    :description="$t('settings.gamepad.diagnostics.description')"
                >
                    <button
                        class="button"
                        @click="showGamepadDiagnostics = !showGamepadDiagnostics"
                        v-interactable
                    >
                        <Remixicon icon="gamepad" />
                        <span>{{ showGamepadDiagnostics ? $t('settings.gamepad.diagnostics.hide') : $t('settings.gamepad.diagnostics.show') }}</span>
                    </button>
                </SettingsItem>
                <GamepadDiagnostics v-if="showGamepadDiagnostics" />
                <SettingsItem
                    :label="$t('settings.experimental.openDebugger.label')"
                    :description="$t('settings.experimental.openDebugger.description')"
                >
                    <button
                        class="button"
                        @click="handleOpenDebugger"
                        v-interactable
                    >
                        <Remixicon icon="bug" />
                        <span>{{ $t('settings.experimental.openDebugger.open') }}</span>
                    </button>
                </SettingsItem>
            </SettingsSection>
        </section>
    </LayoutBase>
</template>

<script setup>
import LayoutBase from '@/layouts/LayoutBase.vue';
import SettingsSection from '@/components/Settings/SettingsSection.vue';
import SettingsItem from '@/components/Settings/SettingsItem.vue';
import Remixicon from '@/components/Remixicon.vue';
import Switch from '@/components/Switch.vue';
import GamepadDiagnostics from '@/components/Settings/GamepadDiagnostics.vue';
import { onMounted, inject, ref, onUnmounted, computed } from 'vue';
import { useI18n } from 'vue-i18n';

const { locale } = useI18n({ useScope: 'global' });
const externalApi = inject('externalApi');
const settingsManager = inject('settingsManager');
const updateManager = inject('updateManager');
const settings = ref({});
const mitt = inject('mitt');
const connect = inject('connect');
const isLoggedIn = ref(false);
const updateAvailable = ref(false);
const appVersion = ref('0.0.0');
const showGamepadDiagnostics = ref(false);
const customsPathIsValid = ref(null);
const roomSyncHostIsValid = computed(() => /^[^\s:]+:\d{1,5}$/.test(settings.value.roomSyncHost ?? ''));

const KONAMI_CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight'];
let konamiProgress = 0;

onMounted(async () => {
    settings.value = await settingsManager.getAll();
    settings.value.gamepadUi ??= 'auto';

    mitt.on('update-check-done', (hasNewRelease) => {
        updateAvailable.value = hasNewRelease;
    });
    appVersion.value = await updateManager.getAppVersion();
    updateAvailable.value = await updateManager.checkForUpdates();
    customsPathIsValid.value = await externalApi.folderExists(settings.value.pathCustoms);

    mitt.on('auth-updated', onAuthUpdated);
    await onAuthUpdated();

    window.addEventListener('keydown', handleKonamiKey);
    mitt.on('bp-direction', handleKonamiDirection);
});

onUnmounted(() => {
    window.removeEventListener('keydown', handleKonamiKey);
    mitt.off('bp-direction', handleKonamiDirection);
    mitt.off('auth-updated', onAuthUpdated);
    mitt.off('update-check-done');
});

async function onAuthUpdated() {
    isLoggedIn.value = await connect.isLoggedIn();
}

function handleGetUpdate() {
    externalApi.openUrl('https://github.com/SpinShare/client-next/releases/latest');
}
async function handleUpdate() {
    updateManager.checkForUpdates();
}

async function handleLogout() {
    await connect.logout();
    mitt.emit('auth-updated');
}

async function handleCustomsSelect() {
    const folderPath = await externalApi.selectFolder(settings.value.pathCustoms);
    if (folderPath) {
        settings.value.pathCustoms = folderPath;
        await handleSave();
    }
}

async function handleCustomsDetect() {
    settings.value.pathCustoms = await settingsManager.getDefaultCustomsPath();
    await handleSave();
}

async function handleMusicFileSelect() {
    const filePath = await externalApi.selectMusicFile(settings.value.musicCustomPath);
    if (filePath) {
        settings.value.musicCustomPath = filePath;
        await handleSave();
    }
}

function handleKonamiDirection(direction) {
    const key = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[direction];
    handleKonamiKey({ key, target: document.activeElement || document.body });
}

async function handleKonamiKey(event) {
    // Arrow keys inside form fields change their values, don't count those
    if (event.target.closest('input, select, textarea')) return;

    if (event.key === KONAMI_CODE[konamiProgress]) {
        konamiProgress++;
    } else {
        konamiProgress = event.key === KONAMI_CODE[0] ? 1 : 0;
    }
    if (konamiProgress < KONAMI_CODE.length) return;

    konamiProgress = 0;
    mitt.emit('sfx-experimental-unlocked');
    settings.value.showExperimentalSettings = true;
    await handleSave();
}

function handleOpenDebugger() {
    externalApi.openDevTools();
}

async function handleSave() {
    if (settings.value.language !== locale.value) {
        locale.value = settings.value.language;
    }

    customsPathIsValid.value = await externalApi.folderExists(settings.value.pathCustoms);

    // Required to lose the reference to the vue reactive state for ipc
    const serializedSettings = JSON.parse(JSON.stringify(settings.value));
    await settingsManager.saveAll(serializedSettings);

    mitt.emit('save-settings', settings.value);
}
</script>

<style scoped>
.page-settings {
    @apply p-10 flex flex-col gap-10;

    & select {
        @apply grow;
    }
}
</style>
