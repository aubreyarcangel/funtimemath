#!/usr/bin/env bash
# Prints SKILLS=<list> for shard <k> of <n>: every n-th skill of the measure's own list (--all), so each
# skill is in exactly one shard, a new skill included.
#
#   shard.sh <k> <n>
set -euo pipefail
node --input-type=module -e "
  const { SKILL_PLANS } = await import('./tools/measure/games.js');
  const [k, n] = [Number(process.argv[1]), Number(process.argv[2])];
  console.log('SKILLS=' + Object.keys(SKILL_PLANS).filter((_, i) => i % n === k - 1).join(','));
" "$1" "$2"
