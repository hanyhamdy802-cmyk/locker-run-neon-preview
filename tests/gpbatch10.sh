#!/bin/bash
# usage: gpbatch10.sh "L:K ..."  (10 runs x 300 s per part tagged bK, seeds 100+10*K; split is per tool call only, every level still gets 100 runs x 300 s)
cd ~/v6; for LP in $1; do L=${LP%%:*}; K=${LP##*:}; bash tests/runGP.sh $L 10 300 $((100+K*10)) b$K > /tmp/gpb_${L}_$K.txt 2>&1; grep -E "^(PASS|FAIL) +gameplayTests.L${L}_safe" /tmp/gpb_${L}_$K.txt | cut -c1-260; done
