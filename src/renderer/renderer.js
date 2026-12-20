import { createApp, watch } from 'vue';
import App from './App.vue';
import '@fontsource-variable/outfit';
import 'remixicon/fonts/remixicon.css';
import '@/assets/css/app.css';
import Router from './router';
import mitt from 'mitt';
import * as Sentry from '@sentry/electron/renderer';
import { createHoverDirective } from '@/modules/hoverDirective';
import { gamepadState, initGamepadState, isBigPicture } from '@/modules/gamepad/state';
import { createNavigation } from '@/modules/gamepad/navigation';
import { createI18n } from 'vue-i18n';
import enMessages from '@/locales/en.json';
import deMessages from '@/locales/de.json';
import frMessages from '@/locales/fr.json';
import esMessages from '@/locales/es.json';
import nlMessages from '@/locales/nl.json';
import ruMessages from '@/locales/ru.json';
import zhMessages from '@/locales/zh.json';
import itMessages from '@/locales/it.json';
import jaMessages from '@/locales/ja.json';
import koMessages from '@/locales/ko.json';
import ptMessages from '@/locales/pt.json';
import speenMessages from '@/locales/speen.json';

Sentry.init({
    dsn: 'https://d1445074964dee4d6d1b2d9f1bae8a7b@o1420803.ingest.us.sentry.io/4509152324222976',
});

const app = createApp(App);
const mittInstance = mitt();

const i18n = createI18n({
    legacy: false,
    // Some messages intentionally contain HTML (rendered with v-html)
    warnHtmlMessage: false,
    locale: (await window.spshSettings.get('language')) || 'en',
    fallbackLocale: 'en',
    messages: {
        en: enMessages,
        de: deMessages,
        fr: frMessages,
        es: esMessages,
        nl: nlMessages,
        ru: ruMessages,
        zh: zhMessages,
        it: itMessages,
        ja: jaMessages,
        ko: koMessages,
        pt: ptMessages,
        speen: speenMessages,
    },
});
app.use(i18n);

window.spshQueue.onQueueChange((queueItems) => {
    mittInstance.emit('queue-change', queueItems);
});
window.spshQueue.onQueueCountChange((queueCount) => {
    mittInstance.emit('queue-count-change', queueCount);
});
window.spshQueue.onItemChange((queueItem) => {
    mittInstance.emit('item-change', queueItem);
});
window.spshQueue.onItemAdd((queueItem) => {
    mittInstance.emit('item-add', queueItem);
});
window.spshQueue.onQueueDone(() => {
    mittInstance.emit('queue-done');
});
window.spshLibrary.onCacheChange((cacheItems) => {
    mittInstance.emit('cache-change', cacheItems);
});
window.spshLibrary.onCacheRebuildStart(() => {
    mittInstance.emit('cache-rebuild-start');
});
window.spshLibrary.onCacheRebuildProgress((status) => {
    mittInstance.emit('cache-rebuild-progress', status);
});
window.spshLibrary.onCacheRebuildDone(() => {
    mittInstance.emit('cache-rebuild-done');
});
window.spshUpdates.onUpdateCheckDone((hasNewRelease) => {
    mittInstance.emit('update-check-done', hasNewRelease);
});
window.spshRoomSync.onStatusChange((status) => {
    mittInstance.emit('room-sync-status-change', status);
});
window.spshRoomSync.onRoomChange((room) => {
    mittInstance.emit('room-sync-room-change', room);
});
window.spshRoomSync.onTrackChange((track) => {
    mittInstance.emit('room-sync-track-change', track);
});
window.spshExternalApi.onWindowFocused(() => {
    mittInstance.emit('window-focused');
});
window.spshExternalApi.onWindowBlurred(() => {
    mittInstance.emit('window-blurred');
});

// Handle deep link navigation
window.spshDeepLink.onNavigateTo((route) => {
    console.log(`Deep link navigation to: ${route}`);
    Router.push(route);
});

app.provide('externalApi', window.spshExternalApi);
app.provide('api', window.spshApi);
app.provide('settingsManager', window.spshSettings);
app.provide('updateManager', window.spshUpdates);
app.provide('libraryManager', window.spshLibrary);
app.provide('queue', window.spshQueue);
app.provide('connect', window.spshConnect);
app.provide('roomSync', window.spshRoomSync);
app.provide('mitt', mittInstance);

/* SOUND EFFECTS */
app.directive('interactable', createHoverDirective());

/* GAMEPAD / BIG PICTURE */
await initGamepadState(window.spshSettings);
const navigation = createNavigation({ router: Router, mitt: mittInstance });
watch(
    isBigPicture,
    (enabled) => {
        if (enabled) {
            navigation.start();
        } else {
            navigation.stop();
        }
    },
    { immediate: true },
);
mittInstance.on('save-settings', (newSettings) => {
    gamepadState.setting = newSettings.gamepadUi || 'auto';
    gamepadState.experimental = !!newSettings.showExperimentalSettings;
});
app.provide('navigation', navigation);

app.use(Router);
app.mount('#app');
