#!/bin/sh
HERE=$(cd "$(dirname "$0")" && pwd)
. "$HERE/lib.sh"

SIGNALS="$HERE/radar-signals.txt"
[ -f "$SIGNALS" ] || exit 0
in_git || exit 0

skipped() {
  case $1 in
    *.md|*.mdx|*radar-signals.txt) return 0 ;;
  esac
  return 1
}

files=$(changed_files | while IFS= read -r file; do
  [ -n "$file" ] && ! skipped "$file" && printf '%s\n' "$file"
done)
[ -n "$files" ] || exit 0

added=$(
  git -C "$PROJECT" diff "$(base)" -U0 --no-color -- . | awk '
    /^\+\+\+ / { file = substr($0, 5); sub(/^b\//, "", file); next }
    /^\+/ { print file "\t" substr($0, 2) }'
  untracked | while IFS= read -r file; do
    [ -f "$PROJECT/$file" ] && LC_ALL=C grep -I -s -- '' "$PROJECT/$file" | sed "s|^|$file	|"
  done
)
added=$(printf '%s\n' "$added" | while IFS= read -r row; do
  file=${row%%	*}
  [ -n "$file" ] && ! skipped "$file" && printf '%s\n' "$row"
done)

while IFS='|' read -r name kind pattern; do
  [ -n "$name" ] || continue
  hit=""
  case $kind in
    path) hit=$(printf '%s\n' "$files" | grep -iE -m 1 -- "$pattern") ;;
    line) hit=$(printf '%s\n' "$added" | cut -f2- | grep -iE -q -- "$pattern" && printf '%s\n' "$added" | while IFS= read -r row; do
        printf '%s\n' "${row#*	}" | grep -iE -q -- "$pattern" && { printf '%s\n' "${row%%	*}"; break; }
      done) ;;
  esac
  [ -n "$hit" ] && printf '%s (%s)\n' "$name" "$hit"
done < "$SIGNALS"
exit 0
