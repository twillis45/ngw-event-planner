# Check 3: headers incl. embed exception, invite preview frames, geolocation allowed by policy (no prompt).
cd /home/user/ngw-event-planner/livecheck; O=domain/cf3; mkdir -p $O
{ TZ=America/New_York date
for u in "https://events.noguessworksystems.com/hostv2/" "https://events.noguessworksystems.com/hostv2/?invite-preview=x" "https://events.noguessworksystems.com/hostv4/" "https://events.noguessworksystems.com/?intake=E2E_TEST_x&embed=1" "https://events.noguessworksystems.com/hostv2/?intake=E2E_TEST_x&embed=1" "https://events.noguessworksystems.com/?intake=E2E_TEST_x"; do echo "== $u"; curl -sI --max-time 15 "$u" | grep -iE "^(HTTP/2|x-frame|content-security|referrer|permissions|strict|x-content)"; done; } > $O/headers.txt
node -e "
const { chromium } = require('playwright'); (async () => { const b = await chromium.launch();
 for (const u of ['https://events.noguessworksystems.com/hostv2/?rsvp=E2E_TEST_nocode', 'https://events.noguessworksystems.com/hostv2/?invite-preview=E2E_TEST_x', 'https://events.noguessworksystems.com/hostv2/']) {
  const c = await b.newContext(); await c.route('**/*', (rt) => ['GET','HEAD','OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
  const p = await c.newPage(); let prompted = false; p.on('dialog', () => { prompted = true; });
  await p.goto(u, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  const r = await p.evaluate(() => { const fp = document.featurePolicy || document.permissionsPolicy; return fp ? { geo: fp.allowsFeature('geolocation'), cam: fp.allowsFeature('camera'), mic: fp.allowsFeature('microphone') } : 'no api'; });
  const st = await c.browser().contexts().length; console.log(JSON.stringify({ u, policy: r, prompted })); await c.close(); }
 await b.close(); })();" > $O/geo.log 2>&1
CASES=frame timeout 900 node frame-check.cjs $O > $O/frame.log 2>&1
echo DONE
