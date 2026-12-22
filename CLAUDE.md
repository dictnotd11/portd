# portd — read before any work

Portfolio site of Ngan Nguyen (Dict). Next.js 15, deployed from `main` to
portd-nu.vercel.app by Vercel.

1. **`docs/STANDARDS.md`** — every rule the owner has settled (motion
   language, sections and names, tokens, CMS, engineering, verification) and
   what was tried and rejected. Follow it; a change against it is a regression.
2. **`docs/LOG.md`** — what each piece of work changed and its effect, newest
   first. Read the latest entries to know where things stand.
3. **`docs/BUGS.md`** — every bug the owner has reported, grouped. Before a
   task, find its group(s) there; after it, re-check every entry in those
   groups (fixed ones too) before pushing, and fix any that came back. A bug
   the owner reports goes in at once, in its group.
4. **`docs/SITEMAP.md`** — the site's pages, which are detail pages, and
   which Go to tab is grey on each (code: `lib/sitemap.ts`).
5. Pull the newest `main` first: other sessions and the owner's CMS and `/map`
   saves commit to it all the time.

When you finish a piece of work, in the same push:
- add an entry at the top of `docs/LOG.md` (format at the top of that file),
  naming the bug groups re-checked;
- update the statuses in `docs/BUGS.md`;
- if the owner settled or reversed a rule, change `docs/STANDARDS.md`, dated.

Talk to the owner in Vietnamese, by the section map's names
(`design/site.yaml`), never by code ids.
