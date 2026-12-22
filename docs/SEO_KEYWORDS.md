# DILO — search words and hashtags (22 Dec 2026)

Source: Google Trends, India, last 12 months (checked 22 Dec 2026). Numbers are Google's relative scores
(100 = the most searched word in that group), not search counts. "Rising" = growing fast this year.

**Rule:** use only words for things DILO really does. DILO does not make videos, does not use AI and does not
print cards, so "wedding invitation video", "AI wedding invitation" and "printed card" are left out on purpose.

## Most searched (India)
| Word | Score | Used on |
|---|---|---|
| invitation card | 100 | `/invitations/`, `/studio/` |
| wedding card | 100 | `/invitations/` |
| wedding invitation card | 100 | `/invitations/` |
| birthday invitation / birthday card invitation | 64 / 62 | `/invitations/`, `/studio/` |
| invitation card design | 63 | `/studio/` |
| invitation card maker | 40 | `/studio/` |
| marriage invitation card | 30 | (same as wedding card) |
| engagement invitation card | 25 | `/invitations/` |
| online wedding invitation | 23 | `/invitations/` |
| invitation card in hindi | 23 | `/invitations/`, `/nimantran/` |
| free invitation card maker | 20 | `/studio/` |
| wedding invitation templates | 20 | `/studio/` |
| online invitation card maker | 17 | `/welcome/`, `/studio/` |
| 1st birthday invitation | 13 | `/invitations/` |
| wishlist app | 56 (in the "wishlist" group) | `/welcome/` |

## Rising this year (India)
| Word | Growth | Used on |
|---|---|---|
| wedding invitation website | +250% | `/invitations/` |
| grah pravesh invitation card | +160% | `/invitations/`, `/nimantran/` |
| housewarming invitation card online editing free | +60% | (grah pravesh) |
| shadi invitation card | +40% | `/invitations/`, `/nimantran/` |
| 1 birthday invitation card | +40% | `/invitations/` |

Left out (DILO doesn't do these): wedding invitation video (56), AI wedding invitation (+70%),
create wedding invitation video (+50%), Canva (another company's name).

## Hashtags for Facebook / Instagram posts
Common tags seen on Indian invitation posts (Instagram search results, Dec 2026). View counts were not measured.

`#DILOWish` `#WeddingInvitation` `#WeddingCard` `#DigitalInvitation` `#EInvite` `#ECard` `#InvitationCard`
`#ShaadiKaCard` `#Shaadi` `#IndianWedding` `#WeddingInvite` `#EngagementInvitation` `#BirthdayInvitation`
`#FirstBirthday` `#GrihaPravesh` `#Housewarming` `#GodhBharai` `#BabyShower` `#Wishlist` `#FamilyWishlist`
`#WhatsAppInvitation` `#OnlineInvitation` `#निमंत्रण` `#शादी`

Tip: 8–15 hashtags per post is enough. Always put `#DILOWish` first.

## Note
Google itself ignores the `keywords` meta tag. What counts: the page **title**, the **description** and the words
on the page. The keywords tag is kept because some other search engines still read it, and it records our list.

## Pictures (Google Images), 22 Dec 2026
- `/designs/` shows a real picture of every design. Google Images reads the picture's **alt text** (we write
  "Royal Heritage: Hindu wedding invitation card design by DILO Wish"), the file name and the words around it.
- The sitemap lists every picture (`<image:loc>`), so Google finds them faster.
- A new design needs a new picture: `npm run serve` (one tab), then `node scripts/design-images.mjs <id>`.
