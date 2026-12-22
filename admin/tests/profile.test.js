import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeProfile,
  parseMemberMarkdown,
  serializeMemberMarkdown,
  summarizeMember
} from "../src/profile.js";

const departments = [
  { slug: "direction", name: "Direction" },
  { slug: "cinematography", name: "Cinematography" }
];

const valid = {
  slug: "alex-rivera",
  name: "Alex Rivera",
  role: "Director",
  description: "A filmmaker working across narrative and documentary.",
  bio: "Alex is a filmmaker working across narrative and documentary projects.",
  departmentSlugs: ["direction", "cinematography"],
  siteStatus: "draft",
  apiStatus: "draft",
  order: 10
};

test("normalizes a valid profile and keeps new publication states draft", () => {
  const value = normalizeProfile(valid, departments);
  assert.equal(value.slug, "alex-rivera");
  assert.equal(value.siteStatus, "draft");
  assert.equal(value.apiStatus, "draft");
  assert.deepEqual(value.disciplines, ["Direction", "Cinematography"]);
});

test("rejects unsafe slugs", () => {
  assert.throws(() => normalizeProfile({ ...valid, slug: "../alex" }, departments), /Slug/);
});

test("rejects unknown departments", () => {
  assert.throws(() => normalizeProfile({ ...valid, departmentSlugs: ["not-real"] }, departments), /Unknown department/);
});

test("rejects HTML in a biography", () => {
  assert.throws(() => normalizeProfile({ ...valid, bio: "<script>alert(1)</script>" }, departments), /HTML/);
});

test("rejects template syntax in a biography", () => {
  assert.throws(() => normalizeProfile({ ...valid, bio: "This is longer text containing {{ secret }}." }, departments), /template syntax/);
});

test("rejects unsafe portrait paths", () => {
  assert.throws(() => normalizeProfile({ ...valid, portrait: "/assets/../private.jpg" }, departments), /safe, site-relative/);
});

test("creates a markdown profile with both publication states", () => {
  const normalized = normalizeProfile(valid, departments);
  const markdown = serializeMemberMarkdown(null, normalized, "create");
  const parsed = parseMemberMarkdown(markdown);
  assert.equal(parsed.data.slug, "alex-rivera");
  assert.equal(parsed.data.siteStatus, "draft");
  assert.equal(parsed.data.apiStatus, "draft");
  assert.match(markdown, /Alex is a filmmaker/);
});

test("summarizes an existing member and validates its filename", () => {
  const markdown = [
    "---",
    "layout: layouts/member.njk",
    "tags: [member]",
    'slug: "alex-rivera"',
    "siteStatus: published",
    "apiStatus: published",
    'name: "Alex Rivera"',
    "---",
    "",
    "Biography of Alex Rivera and their work."
  ].join("\n");
  const summary = summarizeMember("alex-rivera.md", markdown);
  assert.equal(summary.siteStatus, "published");
  assert.equal(summary.apiStatus, "published");
  assert.throws(() => summarizeMember("other.md", markdown), /filename/);
});
