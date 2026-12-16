import { config, fields, singleton } from "@keystatic/core";
import { field, titleOf, type SectionId } from "./lib/sections";

/**
 * The CMS behind /keystatic.
 *
 * Every entry here is one JSON file in /content and, for pictures, one folder
 * in /public/content. lib/content.ts reads those files; the sections read
 * lib/content.ts. Saving in the admin writes the files (local mode, on
 * `npm run dev`) or commits them to GitHub (github mode, on the live site),
 * and Vercel rebuilds from that commit.
 *
 * What is not here on purpose: the big headlines, whose words are cut into
 * masked lines and placed by hand off the Figma frames, and every number in
 * design/tokens.json. Those are composition, not copy.
 *
 * Every title, label and hint below comes from design/sections.json, the
 * section map: rename a section or a field there, not here.
 */

const REPO = "dictnotd11/portd" as const;

const storage =
  process.env.NODE_ENV === "development" && !process.env.NEXT_PUBLIC_CMS_GITHUB_IN_DEV
    ? ({ kind: "local" } as const)
    : ({ kind: "github", repo: REPO } as const);

type Where = SectionId | "site";

const image = (where: Where, path: string, folder: string) =>
  fields.image({
    label: field(where, path).label,
    description: field(where, path).hint,
    directory: `public/content/${folder}`,
    publicPath: `/content/${folder}/`,
    validation: { isRequired: true },
  });

const text = (where: Where, path: string) =>
  fields.text({ label: field(where, path).label, description: field(where, path).hint, validation: { isRequired: true } });

const longText = (where: Where, path: string) =>
  fields.text({
    label: field(where, path).label,
    description: field(where, path).hint,
    multiline: true,
    validation: { isRequired: true },
  });

const optionalText = (where: Where, path: string) =>
  fields.text({ label: field(where, path).label, description: field(where, path).hint });

/** A list's own label, hint and the name of one row when it has no title yet. */
const list = (where: Where, path: string) => {
  const f = field(where, path);
  return { label: f.label, description: f.hint, item: f.item ?? f.label };
};

const posters = list("hero", "items");
const services = list("services", "items");
const works = list("works", "items");
const notes = list("lively", "items");
const socials = list("site", "socials");

export default config({
  storage,
  ui: {
    brand: { name: "Dict portfolio" },
    navigation: {
      "Section": ["hero", "about", "services", "works", "lively"],
      "Dùng chung": ["site"],
    },
  },
  singletons: {
    site: singleton({
      label: titleOf("site"),
      path: "content/site",
      format: { data: "json" },
      schema: {
        bio: longText("site", "bio"),
        email: text("site", "email"),
        zalo: text("site", "zalo"),
        socials: fields.array(
          fields.object({
            label: text("site", "socials.label"),
            href: fields.url({ label: field("site", "socials.href").label, validation: { isRequired: true } }),
          }),
          { label: socials.label, description: socials.description, itemLabel: (p) => p.fields.label.value || socials.item },
        ),
      },
    }),

    hero: singleton({
      label: titleOf("hero"),
      path: "content/hero",
      format: { data: "json" },
      schema: {
        intro: fields.object(
          {
            lead: text("hero", "intro.lead"),
            quiet: text("hero", "intro.quiet"),
            rest: longText("hero", "intro.rest"),
          },
          { label: field("hero", "intro").label, description: field("hero", "intro").hint },
        ),
        // The pictures keep their folder (public/content/posters) and their
        // field name, so every saved picture path stays what it was.
        items: fields.array(
          fields.object({
            title: text("hero", "items.title"),
            image: image("hero", "items.image", "posters"),
          }),
          {
            label: posters.label,
            description: posters.description,
            validation: { length: { min: 1 } },
            itemLabel: (p) => p.fields.title.value || posters.item,
          },
        ),
      },
    }),

    about: singleton({
      label: titleOf("about"),
      path: "content/about",
      format: { data: "json" },
      schema: {
        photo: image("about", "photo", "about"),
        photoAlt: text("about", "photoAlt"),
      },
    }),

    services: singleton({
      label: titleOf("services"),
      path: "content/services",
      format: { data: "json" },
      schema: {
        items: fields.array(
          fields.object({
            title: text("services", "items.title"),
            body: longText("services", "items.body"),
            image: image("services", "items.image", "services"),
            alt: optionalText("services", "items.alt"),
          }),
          {
            label: services.label,
            description: services.description,
            validation: { length: { min: 1 } },
            itemLabel: (p) => p.fields.title.value || services.item,
          },
        ),
      },
    }),

    works: singleton({
      label: titleOf("works"),
      path: "content/works",
      format: { data: "json" },
      schema: {
        items: fields.array(
          fields.object({
            title: text("works", "items.title"),
            year: text("works", "items.year"),
            kind: text("works", "items.kind"),
            href: text("works", "items.href"),
            image: image("works", "items.image", "works"),
          }),
          {
            label: works.label,
            description: works.description,
            validation: { length: { min: 1 } },
            itemLabel: (p) => p.fields.title.value || works.item,
          },
        ),
      },
    }),

    lively: singleton({
      label: titleOf("lively"),
      path: "content/lively",
      format: { data: "json" },
      schema: {
        items: fields.array(
          fields.object({
            tone: fields.select({
              label: field("lively", "items.tone").label,
              options: [
                { label: field("lively", "items.tone.lime").label, value: "lime" },
                { label: field("lively", "items.tone.cream").label, value: "cream" },
              ],
              defaultValue: "lime",
            }),
            label: text("lively", "items.label"),
            title: longText("lively", "items.title"),
            body: longText("lively", "items.body"),
          }),
          {
            label: notes.label,
            description: notes.description,
            validation: { length: { min: 4, max: 4 } },
            itemLabel: (p) => p.fields.title.value.split("\n")[0] || notes.item,
          },
        ),
      },
    }),
  },
});
