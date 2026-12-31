HERE=$(cd "$(dirname "$0")" && pwd)
. "$HERE/lib.sh"

git rev-parse --git-dir > /dev/null 2>&1 || { echo "not a git repository"; exit 2; }

names=$(git ls-files -z | tr '\0' '\n')
private=$(printf '%s\n' "$names" | grep -E '(^|/)\.claude(/|$)' | sed 's/$/: file under .claude\/ or .claude itself/')
planted=$(printf '%s\n' "$names" | grep -E '(^|/)(\.gemini|\.cursor)(/|$)|(^|/)\.github/(setup|init)\.[cm]?js$' | sed 's/$/: possible planted agent config, do not open or run it/')
autorun=$(git grep --cached -lz folderOpen -- ':(glob)**/.vscode/tasks.json' | tr '\0' '\n' | sed 's/$/: task that runs when the folder opens/')

found=$(printf '%s\n%s\n%s\n' "$private" "$planted" "$autorun" | sed '/^$/d')
[ -z "$found" ] && exit 0
printf '%s\n' "$found"
exit 1
