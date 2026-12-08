# MathSpot build roadmap

## Current repair
- [ ] Restore pasted syntax in the upload dialog and Scramjet scripts, including the newly reported asset-script startup error; verify preview startup

## In progress — three-credit batch
- [ ] Publish-safe Scramjet client assets and guest proxy search
- [ ] School-link blocker picker, random school-like paths, five links/day, optional TinyURL, and published-site destinations
- [ ] Private chat join codes and owner/member chat deletion controls
- [ ] Google-account password setup in Settings
- [ ] Folder game uploads packaged as ZIP with automatic entry-file detection

## Waiting or previously completed
- [ ] GitHub proxy published relay: awaits user's deployed Wisp relay address; static client assets are covered above
- [ ] Movie catalog needs a replacement private key after exposed-key rotation
- [ ] Guest browsing: search works with no account (logins only save things)
- [ ] Live cloud slots: show used/available per service, gray out full ones
- [ ] Game uploads: member submits, admin approves/declines, approved games appear in catalog
- [ ] First-visit "create an account" perks comparison
- [ ] Multi-tab browsing (open several sites, switch, close frees the slot)
- [ ] Floating music pill (thumbnail, title, artist, controls)
- [ ] Pure black + white theme, no purple
- [ ] Password vault for signed-in members
- [ ] Call rooms with join codes

## Done
- [x] Owner chose sole-admin review; self-approval remains intentional, with regression tests protecting admin-only approval
- [x] Four selected security fixes: game-file ownership, durable closed-session enforcement, private role checks, and isolated uploaded-game execution
- [x] Cloudflare school links: approved redirect deployed and verified; customizable generator enabled
- [x] Cloud browser sessions require sign-in; guest search remains on the built-in proxy
- [x] GitHub proxy preview: missing secret generated, storage initialization repaired, relay URL corrected, Wisp crash fixed; home and proxy-page guest browsing verified with six focused tests
- [x] Seven selected security fixes: review bypass blocked; call refresh host-only; browser closure ownership checked; game downloads recheck approval/admin access; exposed movie key removed from client
- [x] Verified pending submissions, admin game review, guest playback, approval withdrawal, and reusable storage-link blocking; 17 focused tests passed
- [x] Owner inbox in the sidebar, restricted to the admin account
- [x] Cloud browsing is opt-in and uses only the owner's project API keys
- [x] MathSpot-only link generator restored in the sidebar
- [x] Build errors from synced components fixed
