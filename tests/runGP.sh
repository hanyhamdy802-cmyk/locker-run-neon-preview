#!/bin/bash
# usage: runGP.sh LEVEL RUNS SECS SEEDBASE PART  (one server per call)
cd ~/v6/dist; python3 -m http.server 8099 --bind 127.0.0.1 >/dev/null 2>&1 & SP=$!; sleep 1; cd ~/v6
timeout 110 node tests/gameplayTests.mjs $1 $2 $3 $4 $5; kill $SP
