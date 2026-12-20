import { app } from 'electron';
import { spawn } from 'node:child_process';

const RELAUNCHED_ENV = 'SPINSHARE_X11_RELAUNCHED';

/** Relaunch on X11 if opened by Steam Big Picture mode
 *
 * @param {ReturnType<import('./gamepad').getPlatformInfo>} platformInfo
 * @returns {boolean} true if this process is waiting for the restarted app
 */
export function relaunchOnX11IfNeeded(platformInfo) {
    if (process.platform !== 'linux') return false;
    if (!platformInfo.isSteamBigPicture && !platformInfo.isGamescope) return false;
    if (!process.env.WAYLAND_DISPLAY || !process.env.DISPLAY) return false;
    if (process.argv.some((arg) => arg.startsWith('--ozone-platform=')) || process.env[RELAUNCHED_ENV]) return false;

    console.log('[X11] Started from Steam Big Picture on Wayland, restarting with --ozone-platform=x11');
    const env = { ...process.env, [RELAUNCHED_ENV]: '1' };

    const preload = (env.LD_PRELOAD || '').split(/[: ]/).filter((lib) => lib && !lib.endsWith('gameoverlayrenderer.so'));
    if (preload.length > 0) env.LD_PRELOAD = preload.join(':');
    else delete env.LD_PRELOAD;

    const child = spawn(process.execPath, [...process.argv.slice(1), '--ozone-platform=x11'], { stdio: 'inherit', env });
    child.on('error', (error) => {
        console.error('[X11] Restart failed:', error);
        app.exit(1);
    });
    child.on('exit', (code) => app.exit(code ?? 0));

    const stopChild = () => {
        if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM');
    };
    app.on('will-quit', stopChild);
    process.on('exit', stopChild);

    return true;
}
