#!/usr/bin/env bash
# Decides from the paths a branch changes against main which long jobs could show the change, so the workflow
# can be tried without a push. Reads the paths on standard input, one per line (with -z, ended by NUL bytes,
# as `git diff --name-only -z` gives them), and prints three lines for $GITHUB_OUTPUT:
#
#   long=true|false     the measure and the walk (false only when every path is a doc)
#   flight=true|false   the flight check (true only when a path is in the flight, the app or the rewards, is the
#                       top-level package.json or package-lock.json, which hold three.js's version, or is in doubt)
#   why=<one sentence>  the reason, for the log and the run's summary
#
# A doc is under docs/, .claude/ or reference/, or a *.md file anywhere: none of them reaches what the games
# draw. Every match is case-sensitive: README.MD and src/Flight/ are neither docs nor the flight's. Any doubt runs
# the jobs: an empty list runs everything, since a diff that cannot be worked out must not skip a job, and a path
# git does not normally give (one starting with ./ or /, or with a .. segment) counts as code and as the flight's.
#
#   git diff --no-renames --name-only -z <base> HEAD | changes.sh -z
#   printf '%s\n' docs/a.md src/b.ts | changes.sh
set -euo pipefail
delim=$'\n'
if [ "${1:-}" = -z ]; then delim=''; fi

total=0 code=0 flight=0 odd=0 first_code=''
while IFS= read -r -d "$delim" path || [ -n "$path" ]; do
  [ -n "$path" ] || continue
  total=$((total + 1))
  case $path in
    ./* | /* | .. | ../* | */.. | */../*)
      odd=$((odd + 1)) code=$((code + 1)) flight=$((flight + 1))
      [ -n "$first_code" ] || first_code=${path//[^[:print:]]/?}
      continue
      ;;
  esac
  case $path in
    docs/* | .claude/* | reference/* | *.md) ;;
    *)
      code=$((code + 1))
      # Printable characters only: a newline in a file's name must not start a line of its own in the output.
      [ -n "$first_code" ] || first_code=${path//[^[:print:]]/?}
      ;;
  esac
  case $path in
    src/flight/* | src/app/* | src/rewards/* | tools/flight/* | package.json | package-lock.json) flight=$((flight + 1)) ;;
  esac
done

if [ "$total" = 0 ]; then
  echo 'long=true'
  echo 'flight=true'
  echo 'why=No changed file was listed, so every long job runs.'
elif [ "$code" = 0 ]; then
  echo 'long=false'
  echo 'flight=false'
  echo "why=All $total changed files are docs, which no long job can show: the measure, the walk and the flight check are skipped."
else
  echo 'long=true'
  if [ "$odd" -gt 0 ]; then
    echo 'flight=true'
    echo "why=$code of $total changed files are not docs (the first: $first_code), $odd of them not a plain path from git, which counts as code and as the flight's: every long job runs."
  elif [ "$flight" -gt 0 ]; then
    echo 'flight=true'
    echo "why=$code of $total changed files are not docs (the first: $first_code), $flight of them in the flight, the app, the rewards or three.js's version: every long job runs."
  else
    echo 'flight=false'
    echo "why=$code of $total changed files are not docs (the first: $first_code), and none is in the flight, the app, the rewards or three.js's version: the measure and the walk run, the flight check is skipped."
  fi
fi
