/* Temporary utility: syntax-check every JS module as ESM. */
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.join(
  "C:\\Users\\soroosh\\Desktop\\arag\\marketplace3\\frontend\\js"
);
const tmp = path.join(process.env.TEMP, "atlas_check_tmp.mjs");

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith(".js")) out.push(full);
  }
  return out;
}

const files = walk(root);
let failures = 0;
for (const file of files) {
  fs.copyFileSync(file, tmp);
  try {
    execFileSync(process.execPath, ["--check", tmp], { stdio: ["ignore", "ignore", "pipe"] });
    console.log("OK  " + file.replace(root, ""));
  } catch (err) {
    failures++;
    console.log("FAIL " + file.replace(root, ""));
    console.log(String(err.stderr || err.message).split("\n").slice(0, 6).join("\n"));
  }
}
fs.rmSync(tmp, { force: true });
console.log(failures === 0 ? "\nALL JS FILES OK" : `\n${failures} FAILURES`);
process.exit(failures ? 1 : 0);