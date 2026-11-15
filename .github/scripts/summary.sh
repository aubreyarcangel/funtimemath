#!/usr/bin/env bash
# Writes one long proof's report (the measure or the walk) to the job summary: its result, the lines and
# sections a reader judges by, then the report itself up to MAX lines. The job's log has the whole report.
#
#   summary.sh <title> <report file> <exit code> <sections regex> <lines regex>
#
# A section starts at a line matching <sections regex> and runs to the next empty line; a line matching
# <lines regex> is shown alone.
set -euo pipefail
title=$1 log=$2 code=$3 sections=$4 lines=$5
MAX=300
case $code in
  0) result='passed' ;;
  *) result="failed (exit $code)" ;;
esac
total=$(wc -l < "$log")
{
  echo "### $title: $result"
  echo
  echo '```'
  awk -v s="$sections" -v l="$lines" '
    $0 ~ s { on = 1 }
    on && /^$/ { on = 0 }
    on || $0 ~ l { print }
  ' "$log"
  echo '```'
  echo
  echo "<details><summary>The report ($total lines)</summary>"
  echo
  echo '```'
  head -n "$MAX" "$log"
  echo '```'
  if [ "$total" -gt "$MAX" ]; then echo; echo "The first $MAX lines of $total; the job's log has all of them."; fi
  echo
  echo '</details>'
  echo
} >> "${GITHUB_STEP_SUMMARY:-/dev/stdout}"
