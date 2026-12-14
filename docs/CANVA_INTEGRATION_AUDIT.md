# Canva integration audit (14 Dec 2026)

Phase 2 of the "DILO Creative Studio" brief. Sources are Canva's official developer docs, read on 14 Dec 2026
(links below). Nothing here was tested against Canva's live API: DILO has no Canva developer app, client ID or
secret yet, and creating one is the founder's decision.

> Canva has merged the Apps SDK, the Connect (REST) APIs and MCP into one "Canva Developers SDK"
> (banner on canva.dev, Dec 2026). The REST APIs are now documented under "Canva for your platform".

## 1. What Canva offers a platform like DILO

| Surface | What it is | Where it runs |
|---|---|---|
| **REST APIs** (formerly Connect APIs) | Endpoints to create designs, upload assets, autofill templates, export designs, manage folders and comments, open designs by deep link | DILO's server calls `api.canva.com/rest/v1/...` **on behalf of a Canva user** |
| **Apps SDK** | Apps that run **inside the Canva editor** (a side panel) | canva.com, not dilowish.com |
| **MCP** | Canva tools for AI assistants | Not relevant to DILO customers |

## 2. Supported capabilities (documented)

- **OAuth 2.0 sign-in with the customer's own Canva account.** Public/private apps need user authorization
  (authorization code flow with refresh tokens; revoke and introspect are available). "Service apps" can use
  client credentials. ([Authentication](https://www.canva.dev/docs/apps/rest-apis/authentication/))
- **Autofill:** a design or brand template with tagged "data fields" (text, image) can be filled by API
  (`POST /autofills`), as a new design (`create_from_brand_template`, `create_from_design`) or by updating an
  existing design (`update_design`). It is an asynchronous job you poll.
  ([Autofill guide](https://www.canva.dev/docs/apps/rest-apis/autofill-guide/))
- **Assets:** upload images by file or URL (async upload job). Autofill images must be uploaded assets first.
- **Export:** "Create design export job" exports a finished design to files.
  ([Export reference](https://www.canva.dev/docs/apps/rest-apis/reference/exports/create-design-export-job/))
- **Deep links and return navigation:** send the user to a design in the Canva editor, then back to DILO.
- **Capabilities check:** `Get user capabilities` tells whether the user's plan allows a premium API.
  A missing capability returns `403 Forbidden`. ([Capabilities](https://www.canva.dev/docs/apps/rest-apis/capabilities/))

## 3. Not supported, or not suitable for DILO

| Need in the brief | Canva reality |
|---|---|
| Customers edit **inside dilowish.com** | Editing happens in the **Canva editor on canva.com**. The REST docs describe deep links into Canva, not an editor embedded in DILO. |
| **Interactive** invitation (cover animation, functions that open, RSVP, music, map, Guest Pass, same URL) | Canva exports are **files** (images, PDF, video etc.). DILO's interactive page cannot be produced by Canva. |
| Autofill for **every** customer | Autofill and brand templates need a Canva plan that includes it (Pro, Teams, Enterprise, Education, Nonprofits). A customer on Canva Free gets `403`. **Canva says usage limits "will be introduced in the future".** |
| DILO edits a customer's design silently | Every call is on behalf of a signed-in Canva user with scopes they granted. No "edit any design" access. |
| Preview APIs in production | Preview APIs may change without notice, and public apps using them fail Canva's review. |

## 4. Licensing (commercial use)

From Canva's help page "Use Canva to design digital and physical products for sale" and the Content License
Agreement (section 5):

- Selling **templates** (a wedding invitation counts as a template) is allowed if the design is **original**.
- Templates that contain **Canva Pro content** may be sold **only as Canva template links**, never as PDF or other
  files. Templates with only Free content or our own artwork may be sold as files or links.
- Not allowed: reselling Canva stock content itself, or taking a Canva template, changing the text and selling it.

This matches decision **T14** ("never copy competitor designs; make original ones").

## 5. Authentication and data requirements (if we ever integrate)

- A Canva developer app (Developer Portal), MFA on the Canva account, client ID + **client secret**.
- The secret must live **only on a server** (Cloudflare Worker secret or Supabase Edge Function secret),
  never in the static site. DILO's site is static today, so a server function is required.
- Per-customer Canva tokens are sensitive: store encrypted server-side, with revoke on disconnect.
- A **public** Canva app needs Canva's review.

## 6. Integration options

| Option | Effort | Cost | Value for DILO |
|---|---|---|---|
| **A. No Canva in the product; DILO's own editor** (what exists today) | none | ₹0 | Keeps interactive cards, same URL, RSVP, packages, all under our security rules |
| **B. Design team uses Canva (manually) to sketch new designs**, then we build them natively | low | founder's Canva plan | Faster idea work; no API, no customer tokens |
| **C. Optional "Print / social version in Canva"** for a published invitation: autofill a DILO brand template in the customer's own Canva account, they edit and export there | high (server, OAuth, token storage, review) | customer needs a Canva plan with Autofill; future usage limits | A static printable card or Instagram post, *in addition to* the DILO link |
| **D. A Canva app (Apps SDK) "Send to DILO"** | high | Canva review | Little value: the interactive card cannot be built from a Canva design |

## 7. Recommendation

1. **Keep DILO's native editor and renderer as the core** (option A). Canva cannot produce the interactive,
   same-URL invitation that DILO sells (T13, T15).
2. **Use option B now** for design exploration (no code, no customer data leaves DILO).
3. **Consider option C later**, only as an extra ("print or Instagram version"), after: the founder approves,
   a server function exists, the cost/limit picture of Autofill is clear, and we confirm the licence rules for
   any Canva content used in DILO brand templates.
4. **Do not** build features on Canva preview APIs.

## Open questions for the founder

- Does DILO want a printable / social-media version at all? If yes, option C is the Canva path; a native
  "download as image" from our own renderer is the free alternative.
