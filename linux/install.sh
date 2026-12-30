#!/bin/sh
# Installs Crepuscolo Desktop for the current user (no root needed), in
# ~/.local/share/crepuscolo-desktop. Run `./install.sh --uninstall` to remove it.
set -eu

name=crepuscolo-desktop
here=$(cd "$(dirname "$0")" && pwd)
bin="${XDG_BIN_HOME:-$HOME/.local/bin}"
data="${XDG_DATA_HOME:-$HOME/.local/share}"
home="$data/$name"
entry="$data/applications/$name.desktop"

refresh() {
    command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database -q "$data/applications" || true
    command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -f -t "$data/icons/hicolor" >/dev/null 2>&1 || true
}

# (The kernel cuts a program's name after 15 letters.)
running() { pgrep -u "$(id -u)" -x crepuscolo-desk >/dev/null 2>&1; }
# Just closed, it takes a moment to be gone.
for _ in 1 2 3 4 5; do running || break; sleep 1; done
if running; then
    echo "Crepuscolo Desktop is open: quit it from its tray icon, then try again." >&2
    exit 1
fi

if [ "${1:-}" = "--uninstall" ]; then
    rm -rf "$home"
    rm -f "$bin/$name" "$entry" "${XDG_CONFIG_HOME:-$HOME/.config}/autostart/$name.desktop"
    for size in 16 24 32 48 64 128 256; do
        rm -f "$data/icons/hicolor/${size}x${size}/apps/$name.png"
    done
    refresh
    echo "Crepuscolo Desktop is uninstalled. Your settings and login stay in ~/.config/$name until you delete them."
    exit 0
fi

# Chromium keeps web pages in a sandbox. Some systems let only installed packages make one.
if [ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null || echo 0)" = 1 ]; then
    echo "This system needs the .deb package instead: sudo apt install ./${name}_<version>_amd64.deb" >&2
    exit 1
fi

mkdir -p "$bin" "$data/applications"
rm -rf "$home.new"
cp -r "$here/app" "$home.new"
rm -rf "$home"
mv "$home.new" "$home"
ln -sf "$home/$name" "$bin/$name"
for size in 16 24 32 48 64 128 256; do
    mkdir -p "$data/icons/hicolor/${size}x${size}/apps"
    install -m 644 "$here/icons/icon-${size}.png" "$data/icons/hicolor/${size}x${size}/apps/$name.png"
done
sed "s|^Exec=.*|Exec=\"$home/$name\" %U|" "$here/$name.desktop" > "$entry"
chmod 644 "$entry"
refresh

echo "Crepuscolo Desktop is installed: find it in your app menu, or run $bin/$name"
