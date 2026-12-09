HERE=$(cd "$(dirname "$0")" && pwd)
exec node "$HERE/main.mjs" "$@"
