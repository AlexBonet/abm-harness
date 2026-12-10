HERE=$(cd "$(dirname "$0")" && pwd)
. "$(dirname "$HERE")/reviewer/lib.sh"

[ $# -gt 0 ] || set -- "$(pwd)"
for root in "$@"; do
  PROJECT=$(git -C "$root" rev-parse --show-toplevel 2> /dev/null) || continue
  log="$(state_dir)/edit-checks.log"
  [ -f "$log" ] && cat "$log"
done | awk -F'\t' '{ count[$2 "\t" $3]++ } END { for (key in count) print count[key] "\t" key }' | sort -t "$(printf '\t')" -k2,2 -k3,3
exit 0
