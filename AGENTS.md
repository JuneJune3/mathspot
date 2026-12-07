<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Web browsing routes through the multi-provider router in src/lib/hyperbrowser.functions.ts (Hyperbrowser, Steel, Kernel); openSite requires sign-in, prefers the user's saved key (user_api_keys) over project secrets, and falls back to the next configured provider on failure. Keys stay server-side; only the live view URL reaches the client.
- Personal game ratings are stored on the current device, not represented as community vote counts.
- Cross-origin iframe focus is treated as activity while this tab is visible; parent pages cannot inspect in-game keyboard and mouse events.
- Cloudflare share-link generation stays disabled until the owner approves the dedicated redirect service and its public redirect is verified, preventing dead links.
- Game-file playback and review return bytes only after a fresh approval or admin check; direct storage reads are blocked to prevent reusable signed capabilities.
- Game file references must match the immutable submitter folder at write and read boundaries, preventing cross-owner publication.
- Uploaded game frames use an opaque sandbox origin even during admin review, preventing parent-account access.
- Scramjet relay connections must verify durable active session rows on upgrade and during use, so closure survives process restarts.
- Role lookups expose only the caller's own role except to privileged server operations, preventing administrator enumeration.
- Call-room joins are read-only and only hosts can refresh presence, so join-code holders cannot extend other users' rooms.
- Session closure requires the stored owner or a matching signed guest-proxy token, so session IDs alone cannot stop browsing.
- Movie catalog credentials stay in authenticated server functions, so browser bundles cannot disclose private catalog keys.
- Initialize the Scramjet controller database before activating its service worker, and intercept only proxy requests, to prevent empty-store startup races.
- Proxy launch controls share ProxySearch and authenticated slash-terminated relay URLs; never construct links to an unverified third-party proxy.
- Vault credentials use AES-GCM envelopes bound to the owner and entry ID with a server-only encryption secret; authenticated owner-scoped actions decrypt on demand, never persisting credentials in browser storage or returning passwords in list responses.
