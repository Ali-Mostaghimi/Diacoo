#!/bin/sh
# Starts as root only to make the media disk writable (a freshly mounted volume
# or Liara disk belongs to root), then runs the app as the unprivileged user.
set -e

if [ "$(id -u)" = "0" ]; then
    mkdir -p "$MEDIA_ROOT"
    chown -R django:django "$MEDIA_ROOT" 2>/dev/null || true
    exec setpriv --reuid=django --regid=django --init-groups "$@"
fi

exec "$@"
