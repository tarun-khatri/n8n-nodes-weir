# n8n-nodes-weir

n8n community nodes for [Weir](https://weirapp.io), a read-only data API for public X (Twitter)
posts and profiles. Search posts with X's own operators, read a post and its replies, look up
profiles and timelines, and start workflows when a Weir monitor finds new posts.

[Installation](#installation) · [Credentials](#credentials) · [Operations](#operations) ·
[Weir Trigger](#weir-trigger) · [Credits](#credits) · [Compatibility](#compatibility) ·
[Resources](#resources)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in
the n8n community nodes documentation. In n8n: **Settings > Community Nodes > Install**, then enter
`n8n-nodes-weir`.

## Credentials

1. Sign up at [weirapp.io](https://weirapp.io). Every account gets 5,000 free credits each month;
   no card is needed.
2. Create an API key at [weirapp.io/dashboard/keys](https://weirapp.io/dashboard/keys). It starts
   with `weir_live_`.
3. In n8n, create a **Weir API** credential and paste the key. n8n checks it with a free call that
   spends no credits.

The key is sent as `Authorization: Bearer <key>` to `https://api.weirapp.io`. Weir is read-only: it
never posts, likes or follows. Keys expire on the date you pick when you create them; when one does,
create a new key and update the credential.

## Operations

**Weir** node (also usable as a tool by n8n AI agents):

| Resource | Operation   | What it does                                                                                                                                                                                                                     |
| -------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Post     | Search      | Search public X posts. X operators work as typed (`from:nasa`, `since:2026-12-01`, `filter:media`, `-filter:nativeretweets`), plus filters for accounts, language, minimum likes, replies and reposts, and dates. Latest or top. |
| Post     | Get         | Get one post by its link (x.com or twitter.com) or numeric ID.                                                                                                                                                                   |
| Post     | Get Replies | Get the replies to a post, latest, most liked or most relevant first.                                                                                                                                                            |
| User     | Get         | Get a profile by username, profile link or numeric ID.                                                                                                                                                                           |
| User     | Get Posts   | Get an account's recent posts, newest first.                                                                                                                                                                                     |

List operations have **Limit** and **Return All**. **Simplify** (on by default) keeps the fields most
workflows use: id, url, text, time, author, and counts. Turn it off for the full objects.

## Weir Trigger

Starts a workflow when a Weir **monitor** finds new posts. Create the monitor first in the
[Weir dashboard](https://weirapp.io/dashboard/monitors): watch an X account or a search. The monitor
checks on its own schedule (daily on a free account; hourly, or every 15 minutes for a few
monitors, with any credit pack) and is charged for the posts it finds. The trigger only reads what
the monitor stored, which costs no credits, so polling often is free.

On first activation the trigger remembers the latest result and sends only posts found after that.
A manual test returns the latest five results so you can map fields.

The trigger needs an API key that can read monitors. New keys can by default; if you narrowed a
key's access when you made it, create one with **Monitors: read** at
[weirapp.io/dashboard/keys](https://weirapp.io/dashboard/keys).

## Credits

Weir is prepaid and charges per result: 1 credit per post returned and 2 per profile, plus 1 per
successful call. Failed calls cost nothing. Packs from $5 (25,000 credits) never expire. See
[weirapp.io/pricing](https://weirapp.io/pricing). **Return All** on a broad search can use many
credits; set a **Limit** when you do not need everything.

## Compatibility

Built with n8n's community node CLI. Uses only n8n's built-in HTTP helpers and has no runtime
dependencies.

Tested with n8n 3.5.5 (Docker): n8n registers the Weir node, its AI tool version, the Weir Trigger
and the Weir API credential. The "n8n smoke test" workflow in this repository repeats that check
against the latest n8n image.

## Resources

- [Weir API documentation](https://docs.weirapp.io)
- [Weir OpenAPI description](https://api.weirapp.io/openapi.json)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- Support: support@weirapp.io

## License

[MIT](LICENSE.md)
