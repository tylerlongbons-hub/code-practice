import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "src", "data");
const errors = [];

function fail(message) {
  errors.push(message);
}

const units = JSON.parse(await readFile(path.join(root, "units.json"), "utf8"));
const tips = JSON.parse(await readFile(path.join(root, "tips.json"), "utf8"));
const questionDir = path.join(root, "questions");
const files = (await readdir(questionDir)).filter((name) => name.endsWith(".json")).sort();

if (!Array.isArray(units) || units.length < 16) fail(`expected at least 16 units, found ${units?.length}`);
if (!Array.isArray(tips) || tips.length < 32) fail(`expected at least 32 tips, found ${tips?.length}`);

const unitIds = new Set();
const numbers = new Set();
for (const unit of units) {
  if (!unit || typeof unit.id !== "string" || !unit.name || typeof unit.n !== "number") {
    fail(`unit is missing id, name, or n: ${JSON.stringify(unit)}`);
    continue;
  }
  if (unitIds.has(unit.id)) fail(`duplicate unit id ${unit.id}`);
  unitIds.add(unit.id);
  if (numbers.has(unit.n)) fail(`duplicate unit number ${unit.n}`);
  numbers.add(unit.n);
  if (typeof unit.blurb !== "string" || typeof unit.icon !== "string") fail(`unit ${unit.id} needs an icon and blurb`);
}

for (const tip of tips) {
  if (!tip || typeof tip.title !== "string" || typeof tip.note !== "string") {
    fail(`tip is missing title or note: ${JSON.stringify(tip)?.slice(0, 120)}`);
    continue;
  }
  if (!unitIds.has(tip.u)) fail(`tip "${tip.title}" points at unknown unit ${tip.u}`);
}

const seen = new Map();
let questions = 0;
const perUnit = {};

for (const file of files) {
  const unitId = file.replace(/\.json$/, "");
  if (!unitIds.has(unitId)) fail(`${file} does not match a unit id`);
  const items = JSON.parse(await readFile(path.join(questionDir, file), "utf8"));
  if (!Array.isArray(items)) {
    fail(`${file} is not a list of questions`);
    continue;
  }
  for (const item of items) {
    questions += 1;
    perUnit[item?.u] = (perUnit[item?.u] || 0) + 1;
    const id = item?.id || "(missing id)";
    if (!item || typeof item !== "object") {
      fail(`${file} has a question that is not an object`);
      continue;
    }
    if (typeof item.id !== "string" || !/^[a-z][a-z0-9]*-\d+$/.test(item.id)) fail(`${id} should look like unit-12`);
    if (seen.has(item.id)) fail(`duplicate id ${item.id} (also in ${seen.get(item.id)})`);
    seen.set(item.id, file);
    if (item.u !== unitId) fail(`${id} is in ${file} but says unit ${item.u}`);
    if (!item.id?.startsWith(unitId + "-")) fail(`${id} does not start with ${unitId}-`);
    if (typeof item.q !== "string" || item.q.trim() === "") fail(`${id} is missing a question`);
    if (typeof item.why !== "string" || item.why.trim() === "") fail(`${id} is missing a why`);
    if (typeof item.hint !== "string") fail(`${id} hint must be a string`);
    if (item.k === "mc") checkMc(id, item);
    else if (item.k === "fill") checkFill(id, item);
    else if (item.k === "type") checkType(id, item);
    else if (item.k === "bug") checkBug(id, item);
    else if (item.k === "order") checkOrder(id, item);
    else fail(`${id} has unknown kind ${item.k}`);
  }
}

if (questions < 249) fail(`expected at least 249 questions, found ${questions}`);
for (const unit of units) {
  if (!perUnit[unit.id]) fail(`unit ${unit.id} has no questions`);
}

const template = [...seen.keys()].includes("js-4") ? JSON.parse(await readFile(path.join(questionDir, "js.json"), "utf8")).find((item) => item.id === "js-4") : null;
if (!template?.why?.includes("`Hi ${name}!`")) {
  fail("js-4 should explain the template literal with real backticks");
}

function checkMc(id, item) {
  if (!Array.isArray(item.opts) || item.opts.length < 2) {
    fail(`${id} needs at least two options`);
    return;
  }
  if (!item.opts.every((option) => typeof option === "string" && option.length > 0)) fail(`${id} has an empty option`);
  if (typeof item.ans !== "string" || !item.opts.includes(item.ans)) fail(`${id} answer is not among its options`);
}

function checkFill(id, item) {
  if (typeof item.code !== "string" || !item.code.includes("___")) fail(`${id} fill-in code needs a ___ blank`);
  if (typeof item.ans !== "string" || item.ans.length === 0) {
    fail(`${id} is missing an answer`);
    return;
  }
  if (!Array.isArray(item.chips) || item.chips.length === 0) {
    fail(`${id} is missing chips`);
    return;
  }
  const parts = item.ans.split(";;");
  const blanks = item.code.split("___").length - 1;
  if (blanks !== parts.length) fail(`${id} has ${blanks} blanks but ${parts.length} answer parts`);
  for (const part of parts) {
    const need = parts.filter((value) => value === part).length;
    const have = item.chips.filter((chip) => chip === part).length;
    if (part.length === 0 || have < need) fail(`${id} answer ${JSON.stringify(part)} is not in its chips`);
  }
  if (item.accept != null && !stringList(item.accept)) fail(`${id} accept must be a list of strings`);
}

function checkType(id, item) {
  if (typeof item.ans !== "string" || item.ans.trim() === "") fail(`${id} is missing an answer`);
  if (item.accept != null && !stringList(item.accept)) fail(`${id} accept must be a list of strings`);
}

function checkBug(id, item) {
  if (!Array.isArray(item.lines) || item.lines.length < 2) {
    fail(`${id} needs the code lines`);
    return;
  }
  if (!item.lines.every((line) => typeof line === "string")) fail(`${id} has a line that is not text`);
  const line = Number(item.ans);
  if (!Number.isInteger(line) || String(line) !== String(item.ans) || line < 1 || line > item.lines.length) {
    fail(`${id} bug line ${JSON.stringify(item.ans)} does not exist`);
  }
}

function checkOrder(id, item) {
  if (!Array.isArray(item.lines) || item.lines.length < 2) fail(`${id} needs at least two lines to order`);
  else if (!item.lines.every((line) => typeof line === "string" && line.length > 0)) fail(`${id} has an empty line`);
}

function stringList(value) {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string" && entry.length > 0);
}

if (errors.length) {
  console.error(`Question check failed (${errors.length}):`);
  for (const error of errors) console.error(" - " + error);
  process.exit(1);
}

console.log(`OK: ${units.length} units, ${tips.length} tips, ${questions} questions`);
console.log("Per unit:", Object.entries(perUnit).map(([id, count]) => `${id} ${count}`).join(", "));
