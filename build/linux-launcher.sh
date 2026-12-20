#!/bin/sh
# Launcher for the SpinShare Electron binary on Linux.
#
# When launched from Steam, Steam injects its overlay via
# LD_PRELOAD into every process. The overlay crashes Chromium's GPU process.
# This script strips Steam's overlay from LD_PRELOAD before launching the Electron binary.
# It also disables the Chromium sandbox when the system can't provide one.

if [ -n "$LD_PRELOAD" ]; then
    cleaned=""
    old_ifs="$IFS"
    IFS=': '
    for lib in $LD_PRELOAD; do
        case "$lib" in
            *gameoverlayrenderer.so) ;;
            *) cleaned="${cleaned:+$cleaned:}$lib" ;;
        esac
    done
    IFS="$old_ifs"

    if [ -n "$cleaned" ]; then
        export LD_PRELOAD="$cleaned"
    else
        unset LD_PRELOAD
    fi
fi

# Resolve symlinks
here="$(dirname "$(readlink -f "$0")")"

userns_available() {
    [ "$(cat /proc/sys/kernel/unprivileged_userns_clone 2>/dev/null)" = "0" ] && return 1
    [ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null)" = "1" ] && return 1
    [ "$(cat /proc/sys/user/max_user_namespaces 2>/dev/null)" = "0" ] && return 1

    if command -v unshare >/dev/null 2>&1; then
        unshare --user --map-root-user unshare --user true >/dev/null 2>&1 || return 1
    fi
    return 0
}

suid_sandbox_available() {
    [ -z "$APPIMAGE" ] && [ -u "$here/chrome-sandbox" ] && [ "$(stat -c %u "$here/chrome-sandbox" 2>/dev/null)" = "0" ]
}

if ! userns_available && ! suid_sandbox_available; then
    echo "Chromium sandbox unavailable (user namespaces restricted, no SUID chrome-sandbox), starting with --no-sandbox" >&2
    set -- --no-sandbox "$@"
fi

if { [ "$SteamGamepadUI" = "1" ] || [ "$SteamTenfoot" = "1" ] || [ "$XDG_CURRENT_DESKTOP" = "gamescope" ] || [ -n "$GAMESCOPE_WAYLAND_DISPLAY" ]; } && [ -n "$DISPLAY" ]; then
    set -- --ozone-platform=x11 "$@"
fi

exec "$here/spinshare-client-next.bin" "$@"
