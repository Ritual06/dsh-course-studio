#!/bin/sh
cd "$(dirname "$0")" || exit 1
PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
export PATH
if command -v node >/dev/null 2>&1; then
  node scripts/setup.mjs
  result=$?
else
  echo 'Course Studio needs Node.js 20 or newer.'
  result=1
fi
if [ -t 0 ]; then
  printf 'Press Enter to close...'
  read -r answer
fi
exit "$result"
