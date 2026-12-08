#!/bin/bash
# usage: gpbatch.sh "L:P L:P ..."  (25 runs x 300 s per part, seeds 100+25*P)
cd ~/v6; for LP in $1; do L=${LP%%:*}; P=${LP##*:}; bash tests/runGP.sh $L 25 300 $((100+P*25)) $P > /tmp/gp_${L}_$P.txt 2>&1; grep -E "^(PASS|FAIL) +gameplayTests.L${L}_safe" /tmp/gp_${L}_$P.txt | cut -c1-260; done
