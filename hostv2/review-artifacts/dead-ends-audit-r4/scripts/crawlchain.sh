#!/bin/zsh
# one config at a time, depth 3, DE_MINUTES cap each
S=/private/tmp/claude-501/s/510490168880/scratchpad
CFGS=(
 "wedding:mid:p390:default:dark"
 "pairtrip:mid:p390:neu:dark"
 "pastwedding:mid:p390:neu:light"
 "pairtrip:mid:t820:default:dark"
 "wedding:mid:t820:neu:dark"
 "pastwedding:mid:t820:neu:light"
 "wedding:mid:t1180:default:dark"
 "pairtrip:mid:t1180:neu:dark"
 "cookoutseat:mid:t1180:neu:light"
 "pairtrip:mid:d1440:default:dark"
 "wedding:mid:d1440:neu:dark"
 "pastwedding:mid:d1440:neu:light"
)
for c in $CFGS; do
  n=${c//:/_}
  $S/run4.sh $S/crawl-$n.log DE_CFGS=$c DE_DEPTH=3 DE_MINUTES=${CRAWL_MIN:-14} -- npx playwright test e2e/zzR4Crawl.spec.mjs --retries=0 --project=desktop --reporter=line --timeout=2400000
done
echo CHAIN DONE > $S/crawlchain.done
