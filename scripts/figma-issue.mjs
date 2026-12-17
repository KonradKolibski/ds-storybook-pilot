// Treść issue „Zmieniono: …” po Publish biblioteki w Figmie (ścieżka B). Używa go .github/workflows/figma-issue.yml.
// Webhook podaje każdy wariant osobno (klucz + nazwa „Size=Large, State=Default”), więc warianty grupujemy w zestawy.
// Zestaw ustalamy jednym zapytaniem GET /v1/files/:key/components (zamiast zapytania na wariant, które Figma ucina limitem).
// Na górze issue są komponenty, które mamy w kodzie (figma-map.json). Resztę zwijamy, żeby Publish całej biblioteki nie zalewał issue.

async function getJson(url, token, fetchImpl) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetchImpl(url, { headers: { "X-Figma-Token": token } });
    if (res.status === 429 && attempt < 3) {
      const wait = Number(res.headers.get("retry-after")) || 10;
      await new Promise((r) => setTimeout(r, Math.min(wait, 60) * 1000));
      continue;
    }
    return { status: res.status, body: res.ok ? await res.json() : null };
  }
  return { status: 429, body: null };
}

const entry = (meta) => {
  const set = meta.containing_frame?.containingComponentSet;
  return { nodeId: set?.nodeId ?? meta.node_id, name: set?.name ?? meta.name };
};

/**
 * Klucz komponentu → { nodeId, name } jego zestawu (albo samego komponentu).
 * Najpierw jedno zapytanie o wszystkie komponenty pliku. Klucze, których tam nie ma, odpytujemy pojedynczo,
 * po kolei i najwyżej `maxSingle` razy, żeby nie wpaść w limit zapytań Figmy.
 */
export async function fetchComponentIndex(
  fileKey,
  token,
  keys = [],
  { fetchImpl = fetch, maxSingle = 30 } = {},
) {
  const index = new Map();
  if (!token || !fileKey) return index;
  const { status, body: all } = await getJson(
    `https://api.figma.com/v1/files/${fileKey}/components`,
    token,
    fetchImpl,
  );
  // Status zbiorczego zapytania trafia do logu workflow: 403 oznacza token bez uprawnienia library_content:read.
  index.bulkStatus = status;
  for (const c of all?.meta?.components ?? []) index.set(c.key, entry(c));
  for (const key of keys.filter((k) => !index.has(k)).slice(0, maxSingle)) {
    const { body: one } = await getJson(
      `https://api.figma.com/v1/components/${key}`,
      token,
      fetchImpl,
    );
    if (one?.meta) index.set(key, entry(one.meta));
  }
  return index;
}

export const MAX_NEW_WITHOUT_CODE = 5;
// Ile nazw tokenów wypisać w jednej grupie. Webhook podaje tylko nazwy, wartości czyta /sync-design-system.
export const MAX_TOKEN_NAMES = 30;

function tokenSection(figma) {
  const groups = [
    ["nowe", figma.created_variables],
    ["zmienione", figma.modified_variables],
    ["usunięte", figma.deleted_variables],
  ].filter(([, list]) => list?.length);
  const total = groups.reduce((n, [, list]) => n + list.length, 0);
  const names = (list) => {
    const shown = list.slice(0, MAX_TOKEN_NAMES).map((v) => `\`${String(v.name ?? v.key).replace(/`/g, "")}\``);
    const more = list.length - shown.length;
    return shown.join(", ") + (more > 0 ? ` i ${more} więcej` : "");
  };
  return [
    `### Tokeny (${total})`,
    ...groups.map(([label, list]) => `- ${label} (${list.length}): ${names(list)}`),
    "",
    "Webhook podaje tylko nazwy. Wartości `/sync-design-system` odczyta z Figmy, przed komponentami.",
    "",
  ];
}

const esc = (s) => String(s ?? "").replace(/[|<>`]/g, (ch) => `\\${ch}`);
const isVariant = (name) => /^[^=,]+=/.test(name);

/** Buduje tytuł i treść issue. `index` to wynik fetchComponentIndex, `map` to figma-map.json. */
export function buildIssue(figma, map, index) {
  const changed = [
    ...(figma.created_components ?? []).map((c) => ({ ...c, change: "nowy" })),
    ...(figma.modified_components ?? []).map((c) => ({
      ...c,
      change: "zmieniony",
    })),
    ...(figma.deleted_components ?? []).map((c) => ({
      ...c,
      change: "usunięty",
    })),
  ];
  const variablesChanged =
    (figma.created_variables?.length ?? 0) +
    (figma.modified_variables?.length ?? 0) +
    (figma.deleted_variables?.length ?? 0);
  if (changed.length === 0 && variablesChanged === 0) return null;

  const groups = new Map();
  let unknownVariants = 0;
  // Klucze zestawów z figma-map.json: komponent z kodu rozpoznamy nawet bez odpowiedzi z API Figmy.
  const byKey = new Map(
    map.components
      .filter((m) => m.componentSetKey)
      .map((m) => [m.componentSetKey, m]),
  );
  for (const c of changed) {
    const known = byKey.get(c.key);
    const info =
      index.get(c.key) ??
      (known && { nodeId: known.figmaNodeId, name: known.name });
    // Wariant bez rozpoznanego zestawu (np. usunięty): nie ma sensownej nazwy, liczymy go zbiorczo.
    if (!info && isVariant(c.name)) {
      unknownVariants++;
      continue;
    }
    const id = info?.nodeId ?? `key:${c.key}`;
    const g = groups.get(id) ?? {
      name: info?.name ?? c.name,
      nodeId: info?.nodeId,
      variants: 0,
      changes: new Set(),
    };
    if (isVariant(c.name)) g.variants++;
    g.changes.add(c.change);
    groups.set(id, g);
  }

  for (const g of groups.values()) {
    g.link = g.nodeId
      ? `https://www.figma.com/design/${figma.file_key}/?node-id=${g.nodeId.replace(":", "-")}`
      : "";
    g.mapped = map.components.find(
      (m) =>
        (g.nodeId && m.figmaNodeId === g.nodeId) ||
        m.name.toLowerCase() === String(g.name).toLowerCase(),
    );
  }
  const all = [...groups.values()];
  const inCode = all.filter((g) => g.mapped);
  const others = all.filter((g) => !g.mapped);

  const row = (g) =>
    `| ${esc(g.name)} | ${[...g.changes].join(", ")} | ${g.variants || "–"} | ${g.link ? `[otwórz](${g.link})` : "brak linku"} | ${g.mapped ? `\`${g.mapped.source}\`` : "brak w kodzie"} |`;
  const header = [
    "| Komponent | Zmiana | Warianty | Figma | Plik w kodzie |",
    "| --- | --- | --- | --- | --- |",
  ];
  const commands = inCode
    .filter((g) => g.link)
    .map((g) => `/sync-design-system ${g.link}`);
  // Każde /sync-design-system zaczyna od tokenów, więc osobna komenda jest potrzebna tylko bez komponentów z kodu.
  if (!commands.length && variablesChanged) commands.push("/sync-design-system tokeny");

  const body = [
    `**Publish biblioteki** w pliku ${esc(figma.file_name)} przez ${esc(figma.triggered_by) || "designera"}.`,
    "",
    `> ${esc(figma.description) || "Brak opisu zmiany. Następnym razem dodaj opis przy Publish."}`,
    "",
    "### Komponenty w kodzie",
    ...(inCode.length
      ? [...header, ...inCode.map(row)]
      : ["Żaden komponent z `figma-map.json` się nie zmienił."]),
    "",
    ...(others.length
      ? [
          `<details><summary>Inne komponenty z tego Publish (${others.length}), których nie ma jeszcze w kodzie</summary>`,
          "",
          ...header,
          ...others.map(row),
          "",
          "</details>",
          "",
        ]
      : []),
    unknownVariants
      ? `Liczba wariantów w tabeli może być niepełna: Figma nie podała zestawu dla ${unknownVariants} wariantów.\n`
      : "",
    ...(variablesChanged ? tokenSection(figma) : []),
    "### Do zrobienia (developer DS)",
    "Uruchom w Claude Code, w repo ds-storybook-pilot:",
    "```",
    commands.join("\n") || "/sync-design-system <link do komponentu w Figmie>",
    "```",
  ].join("\n");

  const shown = [...inCode.map((g) => g.name), ...(variablesChanged ? ["tokeny"] : [])];
  const title = shown.length
    ? `Zmieniono: ${shown.join(", ")}${others.length ? ` (+${others.length} spoza kodu)` : ""}`
    : `Nowe w Figmie: ${others.map((g) => g.name).join(", ")}`;
  // Duży Publish bez komponentów z kodu (np. cała biblioteka, Figma dzieli go na paczki) nie zakłada issue.
  // Mały Publish z nowym komponentem zakłada, bo to może być komponent do dodania.
  const skip = inCode.length === 0 && !variablesChanged && others.length > MAX_NEW_WITHOUT_CODE;
  return {
    title: title.slice(0, 200),
    body,
    skip,
    inCode: inCode.length,
    others: others.length,
    unknownVariants,
  };
}
