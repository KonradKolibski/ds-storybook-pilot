import { test } from "node:test";
import assert from "node:assert/strict";
import { diffSnapshots, expand } from "./figma-diff.mjs";

const row = (rad) => ({ rad, fill: "SOLID:primary" });
const before = {
  "Size=Default, State=Default": row("radius-lg"),
  "Size=Default, State=Hover": row("radius-lg"),
  "Size=Large, State=Default": row("radius-lg"),
  "Size=Large, State=Hover": row("radius-lg"),
};

test("zmiana w całym rozmiarze jest opisana jednym wierszem", () => {
  const after = structuredClone(before);
  after["Size=Large, State=Default"].rad = "radius-xl";
  after["Size=Large, State=Hover"].rad = "radius-xl";
  assert.deepEqual(diffSnapshots(before, after), [
    '- rad: "radius-lg" → "radius-xl" (wszystkie Size=Large)',
  ]);
});

test("brak zmian, nowe i usunięte warianty", () => {
  assert.deepEqual(diffSnapshots(before, structuredClone(before)), []);
  const after = structuredClone(before);
  delete after["Size=Large, State=Hover"];
  after["Size=Small, State=Default"] = row("radius-md");
  assert.deepEqual(diffSnapshots(before, after), [
    "- nowe warianty: Size=Small, State=Default",
    "- usunięte warianty: Size=Large, State=Hover",
  ]);
});

test("zmiana w elemencie wewnątrz wariantu wskazuje ten element", () => {
  const b = {
    "State=On": { parts: { Toggle: "14 2 16 16" } },
    "State=Off": { parts: { Toggle: "2 2 16 16" } },
  };
  const a = structuredClone(b);
  a["State=On"].parts.Toggle = "2 2 16 16";
  assert.deepEqual(diffSnapshots(b, a), [
    '- parts.Toggle: "14 2 16 16" → "2 2 16 16" (State=On)',
  ]);
});

test("zwarty zrzut z Figmy rozwija się do wariantów", () => {
  const snap = {
    variants: [
      "Size=S, State=A",
      "Size=S, State=B",
      "Size=L, State=A",
      "Size=L, State=B",
    ],
    props: {
      rad: { "radius-md": "wszystkie Size=S", "radius-xl": "wszystkie Size=L" },
      op: { 1: "pozostałe", 0.5: "Size=L, State=B" },
    },
  };
  assert.deepEqual(expand(snap)["Size=L, State=B"], {
    rad: "radius-xl",
    op: "0.5",
  });
  const after = structuredClone(snap);
  after.props.rad = {
    "radius-md": "wszystkie Size=S; Size=L, State=A",
    "radius-xl": "Size=L, State=B",
  };
  assert.deepEqual(diffSnapshots(snap, after), [
    '- rad: "radius-xl" → "radius-md" (Size=L, State=A)',
  ]);
});

test("zapisane zrzuty z figma-snapshots rozwijają się bez dziur", async () => {
  const fs = await import("node:fs");
  for (const f of fs.readdirSync("figma-snapshots")) {
    const snap = JSON.parse(fs.readFileSync(`figma-snapshots/${f}`, "utf8"));
    const rows = expand(snap);
    for (const n of snap.variants) {
      assert.deepEqual(
        Object.keys(rows[n]).sort(),
        Object.keys(snap.props).sort(),
        `${f}: ${n}`,
      );
    }
  }
});
