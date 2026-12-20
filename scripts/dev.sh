#!/usr/bin/env bash
# Separate process groups include Django's reloader and pnpm's Vite child.
set -u
servers=()
cleanup() {
    trap - INT TERM
    for pid in "${servers[@]}"; do
        kill -TERM -- "-$pid" 2>/dev/null || true
    done
    # Django’s reloader can outlive its worker after the first signal.
    sleep 1
    for pid in "${servers[@]}"; do
        kill -TERM -- "-$pid" 2>/dev/null || true
    done
    wait
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

for target in backend frontend; do
    setsid make --no-print-directory "$target" &
    servers+=("$!")
done
wait -n
