# portd — read before any work

Portfolio site of Ngan Nguyen (Dict). Next.js 15, deployed from `main` to
portd-nu.vercel.app by Vercel.

1. **`docs/STANDARDS.md`** — every rule the owner has settled (motion
   language, sections and names, tokens, CMS, engineering, verification) and
   what was tried and rejected. Follow it; a change against it is a regression.
2. **`docs/LOG.md`** — what each piece of work changed and its effect, newest
   first. Read the latest entries to know where things stand.
3. Pull the newest `main` first: other sessions and the owner's CMS and `/map`
   saves commit to it all the time.

When you finish a piece of work, in the same push:
- add an entry at the top of `docs/LOG.md` (format at the top of that file);
- if the owner settled or reversed a rule, change `docs/STANDARDS.md`, dated.

Talk to the owner in Vietnamese, by the section map's names
(`design/sections.json`), never by code ids.
