ABMH_DIR=${ABMH_DIR:-$(dirname "$HERE")}

cd "${ABMH_ROOT:-$ABMH_DIR/..}" || exit 2

cfg() {
  [ -f "$ABMH_DIR/harness.yaml" ] && sed -n "s/^$1: *//p" "$ABMH_DIR/harness.yaml" | head -n 1 | tr -d '\r' | sed -e 's/[[:space:]]*#.*$//' -e 's/[[:space:]]*$//' -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'$/\1/"
}

cfg_or() {
  value=$(cfg "$1")
  echo "${value:-$2}"
}

docs_dir() {
  cfg_or docsDir 00-docs
}

lower() {
  echo "$1" | tr 'A-Z' 'a-z'
}

PRUNE_NAMES="node_modules build dist venv site-packages Pods DerivedData Vendor vendor"

prune_expr() {
  for name in $PRUNE_NAMES; do printf -- '-name %s -o ' "$name"; done
  printf -- '-name .?*'
}

find_pruned() {
  set -f
  find . \( $(prune_expr) \) -prune -o "$@"
  status=$?
  set +f
  return $status
}

is_pruned_path() {
  case "/$1/" in
    */.[!/]*) return 0 ;;
  esac
  for name in $PRUNE_NAMES; do
    case "/$1/" in
      *"/$name/"*) return 0 ;;
    esac
  done
  return 1
}

src_files() {
  if [ -n "${ABMH_FILES:-}" ]; then
    is_pruned_path "$ABMH_FILES" || printf '%s\n' "$ABMH_FILES"
    return 0
  fi
  set --
  for ext in $EXT; do
    [ $# -gt 0 ] && set -- "$@" -o
    set -- "$@" -name "*.$ext"
  done
  find_pruned -type f \( "$@" \) -print | sed 's|^\./||' | sort
}

web_syntax_enabled() {
  [ "$STACK" = astro-react ] && [ "$(cfg web_syntax)" = true ]
}

listed_src_files() {
  if [ -n "${ABMH_FILES:-}" ]; then printf '%s\n' "$ABMH_FILES"; return 0; fi
  set --
  for ext in $EXT; do
    [ $# -gt 0 ] && set -- "$@" -o
    set -- "$@" -name "*.$ext"
  done
  find . \( -name node_modules -o -name .git -o -name build -o -name dist -o -name .gradle -o -name .abmh -o -name .astro \) -prune -o -type f \( "$@" \) -print | sed 's|^\./||' | sort
}

check_web_code() {
  EXT="$EXT mts cts cjs"
  listed_src_files | node "$HERE/web-code-check.mjs" "$1" "$(cfg generated_sources)" "$(docs_dir)"
}

each_stack() {
  seen=0
  passed=0
  failed=0
  check=$1
  if [ -n "${ABMH_STACK:-}" ]; then set -- "$HERE/stack/$ABMH_STACK.sh"; else set -- "$HERE"/stack/*.sh; fi
  for file in "$@"; do
    [ -f "$file" ] || continue
    seen=$((seen + 1))
    ( . "$file"; "$check" )
    case $? in
      0) passed=$((passed + 1)) ;;
      2) ;;
      *) failed=$((failed + 1)) ;;
    esac
  done
  [ "$seen" -gt 0 ] || { echo "no stack installed (stack pending)"; return 2; }
  [ "$failed" -eq 0 ] || return 1
  [ "$passed" -gt 0 ] || return 2
  return 0
}

changed_files() {
  base=${ABMH_BASE:-HEAD}
  if git rev-parse --verify -q "$base" > /dev/null; then
    { git -c core.quotePath=false diff --name-only --relative "$base"; git -c core.quotePath=false ls-files --others --exclude-standard; } | sort -u
  else
    git -c core.quotePath=false ls-files --cached --others --exclude-standard | sort -u
  fi
}

flat_sql() {
  tr -d '\r' < "$1" | sed 's/--.*$//' | tr '\n' ' ' | sed 's|/\*[^*]*\*/||g'
}

allow_entries() {
  allowlist="$(docs_dir)/secrets-allowlist.txt"
  [ -f "$allowlist" ] || return 0
  awk -F'|' '/^[[:space:]]*(#|$)/ { next } { reason = $2; gsub(/[[:space:]]/, "", reason); path = $1; gsub(/^[[:space:]]+|[[:space:]]+$/, "", path); if (reason != "") print path }' "$allowlist"
}
