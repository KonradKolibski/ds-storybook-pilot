import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import {
  buildIssue,
  closableIssues,
  fetchComponentIndex,
  mergeStates,
  readState,
  render,
  samePublish,
  summarize,
} from "./figma-issue.mjs";

const map = JSON.parse(fs.readFileSync("figma-map.json", "utf8"));
const BUTTON_SET = map.components.find(
  (m) => m.name === "Button",
).componentSetKey;

// Jak przypadkowy Publish całej biblioteki 15.12.2026: zestaw Buttona, 144 jego warianty, inne zestawy i luźne ikony.
const sizes = ["Default", "Large", "Small", "Extra small"];
const buttonVariants = Array.from({ length: 144 }, (_, i) => ({
  key: `btn-${i}`,
  name: `Size=${sizes[i % 4]}, Variant=Primary, State=S${i}`,
}));
const accordionVariants = Array.from({ length: 20 }, (_, i) => ({
  key: `acc-${i}`,
  name: `State=Open, Type=T${i}`,
}));
const icons = Array.from({ length: 40 }, (_, i) => ({
  key: `icon-${i}`,
  name: `Lucide / icon-${i}`,
}));
const publish = {
  file_key: "F",
  file_name: "DS",
  description: "Changed button",
  created_components: [
    { key: BUTTON_SET, name: "Button - Nova" },
    ...buttonVariants,
    ...accordionVariants,
    ...icons,
  ],
};
const index = new Map([
  [BUTTON_SET, { nodeId: "1953:29720", name: "Button - Nova" }],
  ...buttonVariants.map((v) => [
    v.key,
    { nodeId: "1953:29720", name: "Button - Nova" },
  ]),
  ...accordionVariants.map((v) => [
    v.key,
    { nodeId: "1953:33181", name: "Accordion - Nova" },
  ]),
  ...icons.map((v, i) => [v.key, { nodeId: `9:${i}`, name: v.name }]),
]);

test("Publish całej biblioteki: Button w jednym wierszu na górze, reszta zwinięta", () => {
  const issue = buildIssue(publish, map, index);
  assert.equal(issue.skip, false);
  assert.equal(issue.title, "Zmieniono: Button - Nova (+41 spoza kodu)");
  const top = issue.body.split("<details>")[0];
  assert.match(
    top,
    /\| Button - Nova \| nowy \| 144 \| \[otwórz\]\(https:\/\/www\.figma\.com\/design\/F\/\?node-id=1953-29720\) \| `src\/components\/Button\/Button\.tsx` \|/,
  );
  assert.equal(top.match(/^\| (?!Komponent|---)/gm).length, 1);
  assert.match(
    issue.body,
    /<details><summary>Inne komponenty z tego Publish \(41\)/,
  );
  assert.match(issue.body, /\| Accordion - Nova \| nowy \| 20 \|/);
  assert.match(
    issue.body,
    /^\/sync-design-system https:\/\/www\.figma\.com\/design\/F\/\?node-id=1953-29720$/m,
  );
  assert.doesNotMatch(issue.body, /\| (Large|Default|Small) \|/);
});

test("Figma nie odpowiada: Button rozpoznany po kluczu z figma-map.json, warianty policzone zbiorczo", () => {
  const issue = buildIssue(publish, map, new Map());
  assert.match(issue.title, /^Zmieniono: Button \(\+40 spoza kodu\)$/);
  assert.match(
    issue.body,
    /\| Button \| nowy \| – \| \[otwórz\]\(https:\/\/www\.figma\.com\/design\/F\/\?node-id=1953-29720\)/,
  );
  assert.match(
    issue.body,
    /Figma nie podała zestawu dla 164 wariantów\./,
  );
});

test("bez komponentów z kodu i bez tokenów issue nie powstaje, nawet przy jednym komponencie", () => {
  assert.equal(buildIssue({ ...publish, created_components: icons }, map, index).skip, true);
  assert.equal(buildIssue({ ...publish, created_components: icons.slice(0, 1) }, map, index).skip, true);
  assert.equal(buildIssue({ ...publish, created_components: [] }, map, index), null);
});

test("części jednego Publish: stan w treści issue, druga część dopisuje się do pierwszej", () => {
  const first = summarize(
    { ...publish, created_components: icons.slice(0, 3), modified_variables: [{ key: "v1", name: "general/primary" }] },
    map,
    index,
  );
  const issue = render(first, map);
  assert.equal(issue.skip, false);
  assert.deepEqual(readState(issue.body), first);
  const second = summarize(
    { ...publish, created_components: [{ key: BUTTON_SET, name: "Button - Nova" }, ...buttonVariants.slice(0, 4)], modified_variables: [{ key: "v2", name: "general/input" }] },
    map,
    index,
  );
  const merged = render(mergeStates(readState(issue.body), second), map);
  assert.equal(merged.title, "Zmieniono: Button - Nova, tokeny (+3 spoza kodu)");
  assert.match(merged.body, /\| Button - Nova \| nowy \| 4 \|/);
  assert.match(merged.body, /- zmienione \(2\): `general\/primary`, `general\/input`/);
});

test("ten sam Publish: ten sam plik i osoba, issue młodsze niż 15 minut", () => {
  const state = summarize({ ...publish, triggered_by: "ola", modified_variables: [{ key: "v1" }] }, map, index);
  const body = render(state, map).body;
  const now = Date.parse("2026-12-17T08:30:00Z");
  assert.equal(samePublish({ body, created_at: "2026-12-17T08:23:00Z" }, state, now), true);
  assert.equal(samePublish({ body, created_at: "2026-12-17T08:10:00Z" }, state, now), false);
  assert.equal(samePublish({ body, created_at: "2026-12-17T08:29:00Z" }, { ...state, triggered_by: "jan" }, now), false);
  assert.equal(samePublish({ body: "stare issue bez stanu", created_at: "2026-12-17T08:29:00Z" }, state, now), false);
});

test("zamykanie: issue z samymi tokenami zawsze, z komponentem z kodu tylko po jego syncu", () => {
  const tokens = render(summarize({ ...publish, created_components: [], modified_variables: [{ key: "v1" }] }, map, index), map).body;
  const button = render(summarize(publish, map, index), map).body;
  const issues = [
    { number: 1, body: tokens },
    { number: 2, body: button },
    { number: 3, body: "issue sprzed 17.12.2026" },
  ];
  assert.deepEqual(closableIssues(issues, ["1953:15087"], map), [1]);
  assert.deepEqual(closableIssues(issues, ["1953:29720"], map), [1, 2]);
});

test("indeks: jedno zapytanie o komponenty pliku, ponowienie po 429, pojedyncze klucze tylko dla braków", async () => {
  const urls = [];
  let first = true;
  const fetchImpl = async (url) => {
    urls.push(url);
    if (url.endsWith("/files/F/components")) {
      if (first) {
        first = false;
        return new Response("", {
          status: 429,
          headers: { "retry-after": "0" },
        });
      }
      return Response.json({
        meta: {
          components: [
            {
              key: "a",
              node_id: "1:2",
              name: "Size=sm",
              containing_frame: {
                containingComponentSet: { nodeId: "1:1", name: "Button" },
              },
            },
          ],
        },
      });
    }
    return Response.json({ meta: { key: "b", node_id: "5:5", name: "Badge" } });
  };
  const index = await fetchComponentIndex("F", "token", ["a", "b"], {
    fetchImpl,
  });
  assert.deepEqual(index.get("a"), { nodeId: "1:1", name: "Button" });
  assert.deepEqual(index.get("b"), { nodeId: "5:5", name: "Badge" });
  assert.deepEqual(
    urls.map((u) => u.replace("https://api.figma.com/v1", "")),
    ["/files/F/components", "/files/F/components", "/components/b"],
  );
});

test("Publish samych zmiennych: issue „Zmieniono: tokeny” z komendą /sync-design-system tokeny", () => {
  const issue = buildIssue(
    { ...publish, created_components: [], modified_variables: [{ key: "v1", name: "general/primary" }] },
    map,
    index,
  );
  assert.equal(issue.skip, false);
  assert.equal(issue.title, "Zmieniono: tokeny");
  assert.match(issue.body, /\/sync-design-system tokeny/);
  assert.match(issue.body, /### Tokeny \(1\)\n- zmienione \(1\): `general\/primary`/);
  // Z komponentem z kodu komenda jest jedna: /sync-design-system i tak zaczyna od tokenów.
  const both = buildIssue({ ...publish, modified_variables: [{ key: "v1" }] }, map, index);
  assert.match(both.title, /^Zmieniono: Button - Nova, tokeny/);
  assert.doesNotMatch(both.body, /sync-design-system tokeny/);
});


test("lista tokenów w issue: grupy nowe, zmienione, usunięte i skrót przy długiej liście", () => {
  const many = Array.from({ length: 35 }, (_, i) => ({ key: `k${i}`, name: `raw/c${i}` }));
  const issue = buildIssue(
    {
      ...publish,
      created_components: [],
      created_variables: [{ key: "n1", name: "spacing/huge" }],
      modified_variables: many,
      deleted_variables: [{ key: "d1", name: "radius/old" }],
    },
    map,
    index,
  );
  assert.match(issue.body, /### Tokeny \(37\)/);
  assert.match(issue.body, /- nowe \(1\): `spacing\/huge`/);
  assert.match(issue.body, /- zmienione \(35\): `raw\/c0`.*`raw\/c29` i 5 więcej/);
  assert.match(issue.body, /- usunięte \(1\): `radius\/old`/);
});
