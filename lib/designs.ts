import { TEMPLATES, type Template } from "@/lib/invite/templates";
import { OCCASIONS } from "@/lib/invite/occasions";

// Pictures of every invitation design (public/designs/<id>.jpg, made by scripts/design-images.mjs) for the /designs/
// gallery and Google Images. Alt text says what the picture really shows: the design's name and its occasion.
const WORD: Record<string, string> = {
  wedding: "wedding", birthday: "birthday", engagement: "engagement", anniversary: "anniversary",
  baby: "baby shower (godh bharai)", griha: "griha pravesh (housewarming)",
};
const FAITH: Record<string, string> = { hindu: "Hindu ", muslim: "Muslim ", sikh: "Sikh ", christian: "Christian " };

export const designImage = (t: Template) => `/designs/${t.id}.jpg`;
export const designAlt = (t: Template) =>
  `${t.name}: ${t.occasion === "wedding" ? FAITH[t.community] ?? "" : ""}${WORD[t.occasion] ?? t.occasion} invitation card design by DILO Wish`;

/** Designs grouped by occasion, only occasions that are open in the Studio. */
export const DESIGN_GROUPS = OCCASIONS.filter((o) => o.ready)
  .map((o) => ({ occasion: o, designs: TEMPLATES.filter((t) => t.occasion === o.id) }))
  .filter((g) => g.designs.length > 0);
