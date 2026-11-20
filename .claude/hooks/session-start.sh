#!/bin/bash
# Cloud sessions only: turns on the repo's git hooks (.githooks/pre-push, docs/agents/build-and-review.md#both)
# and installs dependencies when node_modules is missing (then keeps that install up to date). The environment
# installs them today, so a session that has them does nothing here but read one git setting.
set -euo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}"

if [ "$(git config --get core.hooksPath || true)" != ".githooks" ]; then
  git config core.hooksPath .githooks
fi

# Install only what this hook must: when node_modules is missing, or when this hook made it (its hash file is
# there) and a file that decides the install has changed since. A node_modules the environment made has no hash
# file and is left as it is.
hashes=node_modules/.session-start.sha256
if [ ! -d node_modules ] || { [ -f "$hashes" ] && ! sha256sum --check --status "$hashes" 2>/dev/null; }; then
  # A stand-in that never matches, so an install that fails part way runs again at the next start.
  mkdir -p node_modules
  echo 'install not finished' > "$hashes"
  npm install --no-audit --no-fund
  sha256sum .claude/hooks/session-start.sh package.json package-lock.json > "$hashes" || rm -f "$hashes"
fi
