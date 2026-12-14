# DILO Creative Studio: audit and phased plan (14 Dec 2026)

Phase 1 of the founder's "DILO AI-Powered Creative & Invitation Studio" brief. **No code changed.** This is the
audit, the gaps, the risks and a proposal waiting for approval. Canva findings: `docs/CANVA_INTEGRATION_AUDIT.md`.

## 1. What already exists (repository audit)

| Area | Today | Where |
|---|---|---|
| Framework | Next.js 16 static export, React 19, Tailwind 4, TypeScript | `app/`, `package.json` |
| Hosting | Cloudflare Workers **static assets only** (no server code) | `wrangler.jsonc`, `site/` |
| Database / auth | Supabase Postgres + Auth (email + password, email links, Turnstile); RLS on; all writes through `SECURITY DEFINER` functions that check `auth.uid()` | `supabase/migrations/0002, 0007–0010`, `lib/auth.ts` |
| Invitation product | 16 interactive designs (wedding 11, birthday 5), one renderer, template = configuration | `lib/invite/templates.ts`, `components/invite/InvitationRenderer.tsx` |
| Editor | Builder with live preview (phone/tablet/desktop), sections: design, names, main date, functions, venue, closing, family, photos, gallery, music, language (EN/HI/both), palettes, openings | `components/invite/Builder.tsx` |
| Customer dashboard | "My invitations" in `/studio/` (signed in), edit, publish, unpublish, delete, Guest Pass, RSVP list | `app/studio/`, `lib/invite/cloud.ts` |
| **Same-URL updates** | ✅ Done. Draft is private; `publish_invitation` freezes a version; the slug never changes; visitors only get the current published version (`get_published_invitation`); 10 versions kept; restore; stale-draft check across devices; 30 publishes/hour limit | `0007_invitations.sql` |
| Packages | Basic / Premium / Luxury, enforced **in the database** at publish, not only in the UI | `lib/invite/packages.ts`, `invitation_apply_package` |
| Photos | Private bucket, ≤ 200 KB, JPEG/PNG/WebP only; public read only while the published version uses it | `0007` storage section |
| Admin | Live admin dashboard (overview, invitations, package change, feedback, survey) | `0009`, `components/admin/LiveAdmin.tsx` |
| Tests | ~580 Playwright tests (phone + desktop, axe accessibility, 360 px audit), DB tests in two migration orders incl. "customer A cannot see/edit customer B", "drafts are not public", "unpublished photos are not public" | `tests/`, `supabase/tests/` |

So the brief's sections 5 (dashboard), 6 (same URL) and most of 7, 12 are **already built and tested** for
weddings and birthdays. The plan below fills the gaps instead of rebuilding.

## 2. Gaps against the brief

| Brief item | Gap |
|---|---|
| 3. 13 categories | Only Wedding and Birthday have designs. 4 more exist as "coming soon". The DB `occasion` check allows only 6 values. |
| 4. Visual styles | Designs are not tagged by style (Royal Indian, Minimal Luxury, Floral, Cinematic Modern, Traditional). |
| 5. Fonts | No font choice yet (colours: approved palettes only). |
| 6. URL shape | Public link is `dilowish.com/i/?s=<slug>`, not `dilowish.com/i/<slug>`. A pretty URL needs a tiny Worker script. |
| 8. Editor flow | One long form, not the 5 steps (Choose design → Details → Appearance → Preview → Publish). |
| 9. AI assistant | Not built. Needs an AI provider (paid) and a server function. |
| 10. Languages | EN / HI / both. Punjabi only inside the Sikh design. Urdu: **not allowed by T3** (see conflicts). |
| 11. Commercial | Packages exist; no "free template" tier, designer-made templates, resellers or promo codes. Payments: **not built (T7)**. |

## 3. Conflicts that need the founder's decision

1. **Brand colours.** The brief lists Dream Rose `#E0457B`, Infinity Violet `#6C4CE0`, Gold `#F5B83D`,
   Ink `#1B1530`, Mist `#F7F5FB`. The live site uses pink `#fd216e`, violet `#3a1ecf`, gold `#ffb000`,
   navy `#0a1440`, mist `#f7f5fb` (`app/globals.css`) and the logo with the gradient "O". Which is official?
   Changing it touches every screen and the contrast tests.
2. **Urdu.** T3 says "No Urdu unless user feedback asks for it", and tests check that no Arabic-script text
   appears. Proposal: prepare right-to-left support in the architecture only; add Urdu content only after the
   founder replaces T3.
3. **Canva.** Canva cannot produce the interactive same-URL card (see the audit). Proposal: native editor stays
   the core; Canva optional later for print/social versions.
4. **AI assistant.** Paid service + server function. Needs a cost estimate and approval (lab rule 9). Same
   choice as Form Saathi (Gemini or Claude API); one server function could serve both.

## 4. Proposed architecture (kept small; reuses what works)

- **Templates stay configuration** (`lib/invite/templates.ts`) with two new fields: `style` (one of the five
  styles) and `fields` (category-specific inputs, e.g. "Business name" for a shop opening, no RSVP/music for a
  condolence). One renderer for all.
- **Categories:** extend `OccasionId` and the DB `occasion` check (migration 0011) to the 13 categories;
  "coming soon" until each has at least one design.
- **Editor:** reorganise the existing Builder into the 5 steps (same fields, same save/publish code), keep the
  live preview.
- **Fonts:** a short list of approved, licensed font pairs per style (no free text fonts), enforced like palettes.
- **Pretty URL:** a ~20-line Cloudflare Worker that serves `/i/index.html` for `/i/<slug>` and keeps
  `/i/?s=` working. Free tier.
- **AI assistant (later, approval needed):** one Supabase Edge Function (or Worker) holding the AI key, with
  per-user daily limits and a monthly cap; returns **suggestions only**, the customer accepts them into the
  draft; never touches a published version.
- **Commercial prep, no payments:** add `tier` (`free` / `premium` / `luxury`) and `designer` to
  `invitation_templates`; promo/reseller tables only when T7 is decided.

## 5. Phased proposal (each phase = one branch + PR, founder approves before the next)

| Phase | Work | Needs approval for |
|---|---|---|
| 1 ✅ | Repository audit (this file) | — |
| 2 ✅ | Canva research (`CANVA_INTEGRATION_AUDIT.md`) | — |
| 3 ◐ | 5-step editor ✅ (14 Dec, brand colours kept: T20). Category/style browsing comes with Phase 4 | — |
| 4 ◐ | Engagement, Baby shower (godh bharai), Griha pravesh are open, 2 designs each with their own openings (14 Dec, T21; migration 0011). Still to do: `style` tags, Haldi, Mehendi, Anniversary | — |
| 5 | Editor: steps, font pairs, category fields | — |
| 6 | DB: migration 0011 (categories, tier, designer) + tests | applying it live |
| 7 | Pretty `/i/<slug>` URLs via Worker | deployment change |
| 8 | Full test + security audit (A–H in the brief) | — |
| 9 | Deployment preparation | deploy |
| later | AI assistant; Canva option C; payments (T7) | cost / founder decisions |

## 6. Risks

- **Scope:** 13 categories × 5 styles is a lot of original design work; one great design per category first.
- **Static hosting:** anything secret (AI keys, Canva secret) needs a server function; never in the site.
- **Fonts and music licensing:** only fonts/tracks with a clear licence (T14).
- **Cultural care:** sacred symbols small, once, optional (T14); no stereotypes.
- **Cost:** AI calls and Canva Autofill (future usage limits) must be capped before launch (decision 9).
