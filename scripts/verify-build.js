const fs = require("node:fs");
const path = require("node:path");

const output = path.resolve(__dirname, "..", "_site");
const requiredFiles = [
  "index.html",
  "films/index.html",
  "collective/index.html",
  "departments/index.html",
  "journal/index.html",
  "about/index.html",
  "contact/index.html",
  "assets/css/styles.css",
  "assets/js/site.js"
];

for (const file of requiredFiles) {
  const target = path.join(output, file);
  if (!fs.existsSync(target)) {
    console.error(`Build check failed: missing _site/${file}`);
    process.exit(1);
  }
}

const homepage = fs.readFileSync(path.join(output, "index.html"), "utf8");
const requiredReferences = [
  { label: "stylesheet", pattern: /href=["']\/assets\/css\/styles\.css["']/ },
  { label: "site JavaScript", pattern: /src=["']\/assets\/js\/site\.js["']/ }
];

for (const reference of requiredReferences) {
  if (!reference.pattern.test(homepage)) {
    console.error(`Build check failed: homepage does not reference the root-level ${reference.label}.`);
    console.error("The custom-domain path prefix should be '/'.");
    process.exit(1);
  }
}

console.log("Build check passed: core pages, CSS, JavaScript and custom-domain asset paths are present.");
