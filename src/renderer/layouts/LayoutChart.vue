<template>
    <LayoutBase>
        <template v-if="!chart">
            <section class="section-center">
                <Loader />
            </section>
        </template>
        <template v-else>
            <audio
                ref="chartPreview"
                :src="chart.paths.ogg"
                @error="handlePreviewError"
                @ended="stopPreview"
            />

            <header class="chart">
                <div
                    v-if="isBigPicture"
                    class="hero-backdrop"
                    :style="`background-image: url('${chart.cover}')`"
                ></div>
                <div
                    class="cover"
                    :style="`background-image: url('${chart.cover}')`"
                ></div>
                <div class="content">
                    <div class="meta">
                        <h1>{{ chart.title }}</h1>
                        <h2>{{ chart.subtitle }}</h2>
                        <p>{{ chart.artist }} &bull; {{ chart.charter }}</p>
                    </div>
                    <div class="info">
                        <div
                            class="installation-status installed"
                            v-if="cacheItem?.updateHash === chart.updateHash"
                        >
                            {{ $t('chart.status.installed') }}
                        </div>
                        <div
                            class="installation-status update"
                            v-if="isOutOfDate"
                        >
                            {{ $t('chart.status.outOfDate') }}
                        </div>
                        <div class="difficulties">
                            <div :class="`difficulty ${chart.hasEasyDifficulty ? 'active' : ''}`">
                                <span>E</span>
                                <span v-if="chart.hasEasyDifficulty">{{ chart.easyDifficulty }}</span>
                            </div>
                            <div :class="`difficulty ${chart.hasNormalDifficulty ? 'active' : ''}`">
                                <span>N</span>
                                <span v-if="chart.hasNormalDifficulty">{{ chart.normalDifficulty }}</span>
                            </div>
                            <div :class="`difficulty ${chart.hasHardDifficulty ? 'active' : ''}`">
                                <span>H</span>
                                <span v-if="chart.hasHardDifficulty">{{ chart.hardDifficulty }}</span>
                            </div>
                            <div :class="`difficulty ${chart.hasExpertDifficulty ? 'active' : ''}`">
                                <span>EX</span>
                                <span v-if="chart.hasExpertDifficulty">{{ chart.expertDifficulty }}</span>
                            </div>
                            <div :class="`difficulty ${chart.hasXDDifficulty ? 'active' : ''}`">
                                <span>XD</span>
                                <span v-if="chart.hasXDDifficulty">{{ chart.XDDifficulty }}</span>
                            </div>
                            <div
                                class="difficulty active"
                                v-if="chart.hasRemiXDDifficulty"
                            >
                                <span>RXD</span>
                                <span>{{ chart.remiXDDifficulty }}</span>
                            </div>
                        </div>
                    </div>
                    <div class="actions">
                        <button
                            class="button brand"
                            @click="handlePlay"
                            data-nav-autofocus
                            v-interactable
                            v-if="cacheItem"
                        >
                            <Remixicon icon="gamepad" />
                            <span>{{ $t('chart.play') }}</span>
                        </button>
                        <button
                            :class="`button ${isInstalled ? '' : 'brand'}`"
                            @click="handleAddToQueue"
                            :data-nav-autofocus="cacheItem ? null : ''"
                            v-interactable
                        >
                            <template v-if="isOutOfDate">
                                <Remixicon icon="refresh" />
                                <span>{{ $t('chart.update') }}</span>
                            </template>
                            <template v-else-if="isInstalled">
                                <Remixicon icon="download" />
                                <span>{{ $t('chart.redownload') }}</span>
                            </template>
                            <template v-else>
                                <Remixicon icon="download" />
                                <span>{{ $t('chart.addToQueue') }}</span>
                            </template>
                        </button>
                        <template v-if="chartPreview && previewAvailable">
                            <button
                                class="button"
                                v-if="!isPreviewPlaying"
                                @click="playPreview"
                                v-interactable
                            >
                                <Remixicon
                                    icon="play"
                                    filled
                                />
                            </button>
                            <button
                                class="button"
                                v-if="isPreviewPlaying"
                                @click="stopPreview"
                                v-interactable
                            >
                                <Remixicon
                                    icon="stop"
                                    filled
                                />
                            </button>
                        </template>
                        <button
                            class="button"
                            @click="handleOpenUrl"
                            v-interactable
                        >
                            <Remixicon
                                icon="external-link"
                                filled
                            />
                        </button>
                        <button
                            class="button"
                            @click="handleCopyLink"
                            v-interactable
                        >
                            <Remixicon icon="clipboard" />
                        </button>
                        <button
                            class="button"
                            @click="handleOpenReport"
                            v-interactable
                        >
                            <Remixicon icon="flag-2" />
                        </button>
                    </div>
                </div>
            </header>
            <nav>
                <TabList>
                    <TabItemLink
                        :to="`/chart/${chartId}`"
                        :label="$t('chart.tabs.detail')"
                    />
                    <TabItemLink
                        :to="`/chart/${chartId}/reviews`"
                        :label="$t('chart.tabs.reviews')"
                    />
                    <TabItemLink
                        :to="`/chart/${chartId}/playlists`"
                        :label="$t('chart.tabs.playlists')"
                    />
                    <TabItemLink
                        :to="`/chart/${chartId}/spinplays`"
                        :label="$t('chart.tabs.spinPlays')"
                    />
                </TabList>
            </nav>
            <main>
                <router-view
                    :key="route.fullPath"
                    :chart="chart"
                />
            </main>

            <dialog
                class="play-dialog"
                ref="playDialog"
            >
                <section class="copy">
                    <SectionHeader :title="$t('chart.playDialog.header')" />
                    <p v-html="$t('chart.playDialog.body', { title: chart.title })" />
                </section>

                <section :class="`options ${chart.hasRemiXDDifficulty ? 'has-remixd' : ''}`">
                    <button
                        class="button"
                        :disabled="!chart.hasEasyDifficulty"
                        @click="() => handlePlayDifficulty(0)"
                        v-interactable
                    >
                        <span>{{ chart.easyDifficulty ?? 'n/a' }}</span>
                        <span>{{ $t('difficulty.easy') }}</span>
                    </button>
                    <button
                        class="button"
                        :disabled="!chart.hasNormalDifficulty"
                        @click="() => handlePlayDifficulty(1)"
                        v-interactable
                    >
                        <span>{{ chart.normalDifficulty ?? 'n/a' }}</span>
                        <span>{{ $t('difficulty.normal') }}</span>
                    </button>
                    <button
                        class="button"
                        :disabled="!chart.hasHardDifficulty"
                        @click="() => handlePlayDifficulty(2)"
                        v-interactable
                    >
                        <span>{{ chart.hardDifficulty ?? 'n/a' }}</span>
                        <span>{{ $t('difficulty.hard') }}</span>
                    </button>
                    <button
                        class="button"
                        :disabled="!chart.hasExpertDifficulty"
                        @click="() => handlePlayDifficulty(3)"
                        v-interactable
                    >
                        <span>{{ chart.expertDifficulty ?? 'n/a' }}</span>
                        <span>{{ $t('difficulty.expert') }}</span>
                    </button>
                    <button
                        class="button"
                        :disabled="!chart.hasXDDifficulty"
                        @click="() => handlePlayDifficulty(4)"
                        v-interactable
                    >
                        <span>{{ chart.XDDifficulty ?? 'n/a' }}</span>
                        <span>{{ $t('difficulty.xd') }}</span>
                    </button>
                    <button
                        class="button"
                        v-if="chart.hasRemiXDDifficulty"
                        @click="() => handlePlayDifficulty(5)"
                        v-interactable
                    >
                        <span>{{ chart.remiXDDifficulty ?? 'n/a' }}</span>
                        <span>{{ $t('difficulty.remixd') }}</span>
                    </button>
                </section>

                <section class="actions">
                    <button
                        class="button brand"
                        @click="handleClosePlay"
                        v-interactable
                    >
                        <Remixicon icon="close" />
                        <span>{{ $t('chart.playDialog.close') }}</span>
                    </button>
                </section>
            </dialog>
        </template>
    </LayoutBase>
</template>

<script setup>
import LayoutBase from '@/layouts/LayoutBase.vue';
import { useRoute } from 'vue-router';
import { computed, inject, onMounted, onUnmounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import TabList from '@/components/Tabs/TabList.vue';
import TabItemLink from '@/components/Tabs/TabItemLink.vue';
import Remixicon from '@/components/Remixicon.vue';
import Loader from '@/components/Loader.vue';
import { DownloadItem } from '../../main/queue/downloadQueueItem';
import SectionHeader from '@/components/SectionHeader.vue';
import router from '@/router';
import { isBigPicture } from '@/modules/gamepad/state';

const mitt = inject('mitt');
const api = inject('api');
const externalApi = inject('externalApi');
const libraryManager = inject('libraryManager');
const queue = inject('queue');
const settingsManager = inject('settingsManager');
const route = useRoute();
const { t } = useI18n();
const chartId = ref(route.params.chartId);
const chart = ref(null);
const cacheItem = ref(null);
const isOutOfDate = computed(() => cacheItem.value?.updateHash && cacheItem.value.updateHash !== chart.value?.updateHash);
const isInstalled = computed(() => cacheItem.value?.updateHash && cacheItem.value.updateHash === chart.value?.updateHash);

const chartPreview = ref(null);
const chartPreviewTimeout = ref(null);
const isPreviewPlaying = ref(false);
const previewAvailable = ref(true);

const playDialog = ref(null);

onMounted(async () => {
    chart.value = await api.getChartDetail(chartId.value);
    if (chart.value === null) {
        externalApi.showDialog({
            title: t('dialogs.chartNotFound.title'),
            type: 'error',
            message: t('dialogs.chartNotFound.message', { id: chartId.value }),
        });
        await router.push('/');
        return;
    }
    cacheItem.value = await libraryManager.get(chart.value.fileReference);
    mitt.on('item-change', onItemChange);
});

async function onItemChange(queueItem) {
    if (queueItem.id !== chart.value?.id) return;
    cacheItem.value = await libraryManager.get(queueItem.fileReference);
}

onUnmounted(() => {
    stopPreview();
    mitt.off('item-change', onItemChange);
});

function handlePlay() {
    playDialog.value.showModal();
}
function handleClosePlay() {
    playDialog.value.close();
}
function handlePlayDifficulty(difficulty) {
    externalApi.openUrl(`steam://run/1058830//play "${cacheItem.value.srtbPath}" difficulty ${difficulty}`);

    setTimeout(() => {
        handleClosePlay();
    }, 500);
}

async function handleAddToQueue() {
    const newDownloadItem = new DownloadItem(chart.value.id, chart.value.cover, chart.value.title, chart.value.artist, chart.value.charter, chart.value.fileReference, isInstalled.value);
    await queue.addQueueItem(newDownloadItem);
}

function handleOpenUrl() {
    externalApi.openUrl(`https://spinsha.re/song/${chart.value.id}`);
}

function handleOpenReport() {
    externalApi.openUrl(`https://spinsha.re/report/song/${chart.value.id}`);
}

function handleCopyLink() {
    externalApi.copyText(`https://spinsha.re/song/${chart.value.id}`);
}

async function playPreview() {
    if (chartPreview.value && previewAvailable.value) {
        chartPreview.value.currentTime = 0;
        chartPreview.value.volume = Math.pow(await settingsManager.get('previewVolume'), 2);
        chartPreview.value.play();
        isPreviewPlaying.value = true;
        mitt.emit('preview-play');

        chartPreviewTimeout.value = setTimeout(() => {
            stopPreview();
        }, 30 * 1000);
    }
}

function stopPreview() {
    if (chartPreview.value && isPreviewPlaying.value) {
        chartPreview.value.pause();
        chartPreview.value.currentTime = 0;
        isPreviewPlaying.value = false;
        clearTimeout(chartPreviewTimeout.value);
        mitt.emit('preview-stop');
    }
}

function handlePreviewError(event) {
    console.log('Preview audio failed to load:', event);
    previewAvailable.value = false;
}

watch(
    () => route.params.chartId,
    async (newChartId) => {
        if (!newChartId || newChartId === chartId.value) return;
        stopPreview();
        chartId.value = route.params.chartId;
        chart.value = await api.getChartDetail(chartId.value);
        if (chart.value === null) {
            externalApi.showDialog({
                title: t('dialogs.chartNotFound.title'),
                type: 'error',
                message: t('dialogs.chartNotFound.message', { id: chartId.value }),
            });
            await router.push('/');
            return;
        }
        cacheItem.value = await libraryManager.get(chart.value.fileReference);
    },
);
</script>

<style scoped>
header.chart {
    @apply p-10 flex flex-col gap-4;

    & .cover {
        @apply aspect-square w-[172px] rounded bg-center bg-cover;
    }
    & .content {
        @apply flex flex-col gap-3;

        & .meta {
            @apply flex flex-col;

            & h1 {
                @apply text-lg mb-[-3px] line-clamp-1;
            }
            & h2 {
                @apply text-base-500 dark:text-base-300 line-clamp-1;
            }
            & p {
                @apply text-base-500 dark:text-base-300 line-clamp-1;
            }
        }
        & .info {
            @apply flex flex-wrap gap-2;

            & .installation-status {
                @apply text-xs py-0.5 px-1.5 rounded;

                &.installed {
                    @apply bg-green-800 text-green-50;
                }
                &.update {
                    @apply bg-purple-800 text-purple-50;
                }
            }

            & .difficulties {
                @apply flex flex-wrap gap-1 items-center;

                & .difficulty {
                    @apply flex items-center gap-1 opacity-40 text-xs py-0.5 px-1.5 rounded;

                    & span:nth-child(1) {
                        @apply font-bold;
                    }
                    &.active {
                        @apply opacity-100 bg-base-200 dark:bg-base-900;
                    }
                }
            }
        }
        & .actions {
            @apply flex flex-wrap gap-2 mt-2;
        }
    }
}

.play-dialog:open {
    @apply bg-base-900 text-base-100 w-full max-w-[500px] m-auto rounded-md p-10 flex flex-col gap-4 transition-all border border-base-300 dark:border-base-800;

    @starting-style {
        @apply opacity-0;
    }

    &::backdrop {
        @apply fixed inset-0 p-5 flex flex-col justify-center items-center z-100 backdrop-blur-md backdrop-brightness-75 transition-all;

        @starting-style {
            @apply opacity-0;
        }
    }

    & .copy {
        @apply flex flex-col gap-2;

        & h1 {
            @apply text-xl;
        }
        & p {
            @apply text-base-500 dark:text-base-300;
        }
    }

    & .options {
        @apply grid grid-cols-5 gap-2;

        &.has-remixd {
            @apply grid-cols-3;
        }

        & .button {
            @apply flex-col h-auto gap-0.5 items-center justify-center py-2 bg-base-800;

            & span:nth-child(1) {
                @apply text-2xl font-bold;
            }
            & span:nth-child(2) {
                @apply text-base-500 dark:text-base-300;
            }

            &:not(:disabled):hover {
                @apply bg-base-700;
            }
        }
    }

    & .actions {
        @apply flex justify-end;
    }
}
nav {
    @apply sticky top-0 z-5  bg-base-50 dark:bg-base-950;
}

:root.big-picture header.chart {
    @apply grid grid-cols-[auto_1fr] items-end gap-8 px-10 pt-8 pb-8 relative isolate overflow-hidden;

    & .hero-backdrop {
        @apply absolute inset-0 bg-cover bg-center -z-10 pointer-events-none;
        filter: blur(50px) saturate(1.5);
        opacity: 0.35;
        transform: scale(1.3);
        mask-image: linear-gradient(to bottom, black 40%, transparent);
    }
    & .cover {
        @apply w-[220px] rounded-lg shadow-2xl;
    }
    & .content {
        @apply gap-4;

        & .meta h1 {
            @apply text-3xl font-bold mb-1;
        }
        & .meta h2,
        & .meta p {
            @apply text-lg;
        }
        & .info .installation-status,
        & .info .difficulties .difficulty {
            @apply text-sm px-2 py-1;
        }
    }
}
:root.big-picture .play-dialog:open {
    @apply max-w-[720px];

    & .options .button {
        @apply py-4;
    }
}

@media screen and (min-width: 1100px) {
    header.chart {
        @apply grid grid-cols-[auto_1fr] items-center;
    }
}
</style>
