#!/bin/bash
# runs gameplayTests per level sequentially (server per call)
cd ~/v6/dist; python3 -m http.server 8099 --bind 127.0.0.1 >/dev/null 2>&1 & SP=$!; sleep 1; cd ~/v6
for L in "$@"; do timeout 200 node tests/gameplayTests.mjs $L ${RUNS:-25} ${SECS:-300} ${SB:-100}; done; kill $SP
