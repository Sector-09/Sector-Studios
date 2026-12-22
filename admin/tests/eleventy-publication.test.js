import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { eleventyComputed } = require("../../src/members/members.11tydata.js");

const permalink = eleventyComputed.permalink;
const exclude = eleventyComputed.eleventyExcludeFromCollections;

test("explicit website drafts get no public member detail page", () => {
  const data = { tags: ["member"], slug: "new-member", siteStatus: "draft" };
  assert.equal(permalink(data), false);
  assert.equal(exclude(data), true);
});

test("published member profiles retain their normal detail URL", () => {
  const data = { tags: ["member"], slug: "new-member", siteStatus: "published" };
  assert.equal(permalink(data), "/collective/new-member/index.html");
  assert.equal(exclude(data), false);
});

test("legacy profiles without siteStatus keep their existing visibility", () => {
  const data = { tags: ["member"], slug: "legacy-member" };
  assert.equal(permalink(data), "/collective/legacy-member/index.html");
  assert.equal(exclude(data), false);
});

test("non-member files in the members folder do not publish as profiles", () => {
  const data = { tags: [], slug: "readme" };
  assert.equal(permalink(data), false);
  assert.equal(exclude(data), true);
});
