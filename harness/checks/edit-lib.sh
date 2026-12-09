fix_sentence() {
  awk -F'|' -v id="$1" 'NF == 4 && $2 ~ "^ *" id " *$" { gsub(/^ +| +$/, "", $3); print $3 }' "$HARNESS/packs/code.md"
}

json_text() {
  sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' | awk 'BEGIN { ORS = "" } { print $0 "\\n" }'
}

stack_of() {
  for candidate in "$HERE"/stack/*.sh; do
    [ -f "$candidate" ] || continue
    exts=$(sed -n 's/^EXT="\(.*\)"$/\1/p' "$candidate")
    case " $exts " in
      *" $1 "*) basename "$candidate" .sh; return ;;
    esac
  done
}

resolve_project() {
  ROOT=$1
  while [ ! -f "$ROOT/.abmh/harness.yaml" ] && [ "$ROOT" != / ]; do ROOT=$(dirname "$ROOT"); done
  if [ -f "$ROOT/.abmh/harness.yaml" ]; then
    SETTINGS="$ROOT/.abmh"
    return 0
  fi
  SETTINGS=$HARNESS
  ROOT=$(git -C "$1" rev-parse --show-toplevel 2> /dev/null)
}

stop_tree() {
  for child in $(pgrep -P "$1" 2> /dev/null); do stop_tree "$child"; done
  kill "$1" 2> /dev/null
}
