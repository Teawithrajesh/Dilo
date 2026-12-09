# Invitations: next unique features (suggested 9 Dec 2026, waiting for the founder)

A normal card tells everyone the same thing. These features use what only a live link can do.

| # | Feature | What it solves | Cost |
|---|---|---|---|
| 1 | **Guest Pass · मेहमान पास** | Every family gets its own link: their name on the cover, only the functions they are invited to, and their seats ("Sharma family · 4 guests"). Indian weddings invite different people to different functions; today that needs several cards. | Free |
| 2 | **Shaadi ka din · Live day mode** | On the wedding days the card turns into a live timeline: "Baraat is leaving now", "Pheras at 9:15", the next function in 40 min. The host updates it with one tap. | Free |
| 3 | **Stay & travel desk** | For outstation guests: they fill in their arrival (train or flight, time). The host gets an arrivals list. Each guest sees their hotel/room, pickup and a contact person ("Rahul bhaiya, call"). | Free |
| 4 | **Ashirwad wall · आशीर्वाद** | Guests leave written blessings. The couple keeps them as a keepsake page after the wedding. No money words (decision 3). | Free |
| 5 | **Khane ki pasand** | RSVP asks veg / Jain / no onion-garlic / kids' meals; the caterer gets a count per function. | Free |
| 6 | **Couple quiz** | "How well do you know Riya & Kabir?" 5 questions; the score card can be shared. Good for the sangeet. | Free |
| 7 | **Reception seat finder** | At the venue a guest types their name and sees "Table 7". Use with the QR at the entrance. | Free |

Not suggested now: a shared photo album after the wedding (storage cost, decision 9); WhatsApp reminders (paid API, later).

## First: Guest Pass (short script)

**Host (dashboard, new step "Guests · मेहमान"):**
1. Adds a family: name ("Sharma family"), seats (4), and ticks the functions they are invited to (Haldi ☐, Sangeet ☑,
   Wedding ☑, Reception ☑). Can also paste a list of names, one per line.
2. Each family gets its own link: `dilowish.com/i/?s=riya-kabir-7k2f&g=sharma-x8k2`. Buttons per family: WhatsApp ·
   Copy · QR.
3. A list shows the status of each family: Not opened → Opened → Replied (Yes 3 / No).

**Guest (opens their link):**
1. The cover says **"Sharma family, you are invited · शर्मा परिवार, आप आमंत्रित हैं"** above the couple's names.
2. Only their functions appear. The others are not shown at all (no hurt feelings).
3. RSVP: the name is already filled in, guests are capped at their seats ("up to 4"), and it asks which of *their*
   functions they will attend.
4. The general link (without `&g=`) still works for everyone else and shows all public functions.

**Rules:**
- The family code is random and can't be guessed.
- A guest never sees other families' names or numbers.
- The host can switch a family's link off.
- Opened / replied is shown only to the host.
- Database: a new `invitation_guests` table (owner-only, RLS) plus a check in `get_published_invitation` and the RSVP
  function. **This needs a migration, so it needs approval first.**
- Package: Premium and Luxury. Basic has one general link.

**Status (9 Dec 2026):** step 1 (demo) and step 2 (tests) are done. The host side is in the Share panel after publishing.

**Build order:**
1. Demo (on this phone).
2. Tests.
3. Migration (after approval).
4. Phase C wiring.
