#!/bin/sh
HERE=$(cd "$(dirname "$0")" && pwd)
. "$HERE/lib.sh"

input=$(cat)
[ -n "${ABMH_REVIEWING:-}" ] && exit 0
if [ "${1:-}" = prompt ]; then
  case ${CLAUDE_CODE_ENTRYPOINT:-} in sdk*) exit 0 ;; esac
  printf 'ABMH plan first: if this message asks for a change, reply with a mini plan (1 to 4 points: what you understood, what changes, what stays untouched, rough time), end with %s and stop: no edits before the owner says yes. If it asks to review, look or give an opinion, answer with a proposal and stop. Go on without waiting only when the message approves a plan already shown, says "sin plan" or "hazlo directo", or is an automatic notice inside approved work. Anything outside the approved plan: stop and ask.\n' "$ASK_MARK"
  exit 0
fi
in_git || exit 0

session=$(session_of "$input")
state=$(state_dir)
track="$state/track-$session"
digest() { [ -n "$1" ] && printf '%s\n' "$1" | shasum -a 256 | cut -c1-12; }

case ${1:-} in
  session-start)
    list=$(changed_files | counted)
    fp=$(digest "$list") || fp=clean
    [ -n "$session" ] && [ ! -f "$state/session-$session" ] && printf '%s\n' "$fp" > "$state/session-$session"
    [ -n "$session" ] && [ ! -f "$state/scope-$session" ] && scope_of "$input" > "$state/scope-$session"
    exit 0
    ;;
  stop)
    printf '%s' "$input" | grep -q '"stop_hook_active" *: *true' && exit 0
    waiting "$input" && exit 0
    if [ -n "$session" ] && [ -f "$track" ]; then
      list=$(counted < "$track")
      [ -n "$list" ] || exit 0
    else
      list=$(changed_files | counted)
      [ -n "$list" ] || exit 0
      [ -n "$session" ] && [ -f "$state/session-$session" ] && [ "$(cat "$state/session-$session")" = "$(digest "$list")" ] && exit 0
    fi
    fp=$(digest "$list")
    [ -f "$state/reviewed" ] && [ -z "$(printf '%s\n' "$list" | grep -Fxv -f "$state/reviewed")" ] && exit 0
    where=$(printf '%s' "$ABMH_DIR" | tr '\n\r\t' '   ' | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g')
    printf '{"decision":"block","reason":"ABMH Revision gate: this session changed code or config (%s) with no Reviewer verdict. The owner never has to ask for the review: do not ask whether to run it. If the task is done, run: sh %s/reviewer/review.sh --coder claude --size small|large --task <what was asked> --claims <what you will tell the owner you did>. APPROVED closes; first REJECTED: fix and run it again; second REJECTED: stop and tell the owner why. If you are mid-task or waiting for the owner or a background task, say so in one line marked %s and stop."}\n' "$fp" "$where" "$ASK_MARK"
    exit 0
    ;;
esac
exit 0
