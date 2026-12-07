# MathSpot build roadmap

## In progress
- [ ] Two selected self-approval findings: awaiting confirmation because another admin would need to approve the owner's uploads
- [ ] Connect member password vault with encrypted cloud saving, generation, copy controls, and verified owner-only access
- [ ] GitHub proxy on published site: awaits user's deployed relay address; published proxy assets currently return missing-file errors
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
