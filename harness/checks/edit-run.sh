HERE=$(cd "$(dirname "$0")" && pwd)
. "$HERE/lib.sh"

rel=$1
stack=$2
ROOT=$(pwd)
tmp=$(mktemp -d) || exit 2
trap 'rm -rf "$tmp"' EXIT

hit_lines() {
  awk -v prefix="$rel:" 'index($0, prefix) == 1 && $0 ~ /^[^ ]*:[0-9]+ /'
}

run_rule() {
  ABMH_ROOT=$1 ABMH_FILES=$rel ABMH_STACK=$stack sh "$HERE/$2" 2>&1 < /dev/null
}

link_support() {
  for item in node_modules "$(docs_dir | cut -d/ -f1)" "$(cfg generated_sources | cut -d/ -f1)"; do
    [ -n "$item" ] && [ -e "$ROOT/$item" ] && [ ! -e "$tmp/$item" ] && ln -s "$ROOT/$item" "$tmp/$item"
  done
}

earlier_count() {
  git cat-file -e "HEAD:$rel" 2> /dev/null || { echo 0; return; }
  mkdir -p "$tmp/$(dirname "$rel")"
  git show "HEAD:$rel" > "$tmp/$rel" 2> /dev/null || { echo 0; return; }
  link_support
  run_rule "$tmp" "$1" | hit_lines | grep -c .
}

for id in COD-01 COD-02 COD-03 COD-04 COD-05; do
  script="cod-${id#COD-}.sh"
  output=$(run_rule "$ROOT" "$script")
  code=$?
  hits=$(printf '%s\n' "$output" | hit_lines)
  if [ -n "$hits" ]; then
    kind=new
    [ "$(printf '%s\n' "$hits" | grep -c .)" -le "$(earlier_count "$script")" ] && kind=old
    printf '%s\n' "$hits" | while IFS= read -r line; do printf '%s\t%s\t%s\n' "$id" "$kind" "$line"; done
  elif [ "$code" -eq 1 ]; then
    printf '%s\tfail\t%s\n' "$id" "$rel"
  fi
done
exit 0
