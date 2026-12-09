HERE=$(cd "$(dirname "$0")" && pwd)
HARNESS=$(dirname "$HERE")
[ -f "$HARNESS/reviewer/lib.sh" ] || exit 0
. "$HARNESS/reviewer/lib.sh"
. "$HERE/edit-lib.sh"

input=$(cat)
case $(json_field "$input" tool_name) in
  Edit|Write|MultiEdit|NotebookEdit) ;;
  *) exit 0 ;;
esac
file=$(json_field "$input" file_path)
[ -n "$file" ] || file=$(json_field "$input" notebook_path)
[ -f "$file" ] || exit 0
dir=$(cd "$(dirname "$file")" 2> /dev/null && pwd -P) || exit 0
abs="$dir/$(basename "$file")"

stack=$(stack_of "${abs##*.}")
[ -n "$stack" ] || exit 0
resolve_project "$dir"
[ -n "$ROOT" ] || exit 0
rel=${abs#"$ROOT"/}
mode=$(yaml_value edit_checks "$SETTINGS/harness.yaml")
case $mode in
  off) exit 0 ;;
  block) ;;
  *) mode=warn ;;
esac

PROJECT=$ROOT
state=""
in_git && state=$(state_dir)
session=$(session_of "$input")
log() {
  [ -n "$state" ] && printf '%s\t%s\t%s\t%s\n' "$(date +%Y-%m-%dT%H:%M:%S)" "$(basename "$ROOT")" "$1" "$rel" >> "$state/edit-checks.log"
}

results=$(mktemp) || exit 0
ABMH_DIR=$SETTINGS ABMH_ROOT=$ROOT sh "$HERE/edit-run.sh" "$rel" "$stack" > "$results" 2> /dev/null &
worker=$!
( sleep "${ABMH_EDIT_BUDGET:-2}"; stop_tree "$worker" ) > /dev/null 2>&1 &
watchdog=$!
{ wait "$worker"; } 2> /dev/null
status=$?
{ pkill -P "$watchdog"; kill "$watchdog"; wait "$watchdog"; } > /dev/null 2>&1
if [ "$status" -ne 0 ]; then
  log "NOT RUN"
  rm -f "$results"
  exit 0
fi

tab=$(printf '\t')
seen="${state:+$state/edit-seen-${session:-none}}"
message=""
introduced=0
for id in $(cut -f1 "$results" | sort -u); do
  if grep -Eq "^$id${tab}fail${tab}" "$results"; then log "NOT RUN"; continue; fi
  grep -Eq "^$id${tab}new${tab}" "$results" && kind=new || kind=old
  key="$id $rel"
  if [ "$kind" = old ] && [ -n "$seen" ] && grep -Fxq -- "$key" "$seen" 2> /dev/null; then continue; fi
  [ "$kind" = new ] && introduced=1
  [ -n "$seen" ] && printf '%s\n' "$key" >> "$seen"
  lines=$(grep -E "^$id${tab}(new|old)${tab}" "$results" | cut -f3)
  [ -n "$lines" ] || continue
  message="$message$(printf '%s\n' "$lines" | sed "s/^/$id /")
  Fix: $(fix_sentence "$id")
"
  log "$id"
done
rm -f "$results"
[ -n "$message" ] || exit 0

if [ "$mode" = block ] && [ "$introduced" -eq 1 ]; then
  printf '%s' "$message" >&2
  exit 2
fi
printf '{"hookSpecificOutput":{"hookEventName":"PostToolUse","additionalContext":"%s"}}\n' "$(printf '%s' "$message" | json_text)"
exit 0
