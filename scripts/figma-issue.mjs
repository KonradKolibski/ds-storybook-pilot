// Treść issue „Zmieniono: …” po Publish biblioteki w Figmie (ścieżka B). Używa go .github/workflows/figma-issue.yml.
// Webhook podaje każdy wariant osobno (klucz + nazwa „Size=Large, State=Default”), więc warianty grupujemy w zestawy.
// Zestaw ustalamy jednym zapytaniem GET /v1/files/:key/components (zamiast zapytania na wariant, które Figma ucina limitem).
// Na górze issue są komponenty, które mamy w kodzie (figma-map.json). Resztę zwijamy, żeby Publish całej biblioteki nie zalewał issue.
// Figma dzieli duży Publish na kilka webhooków. Stan issue (komponenty i tokeny) jest zapisany w ukrytym komentarzu
// na końcu treści, więc kolejna część tego samego Publish dopisuje się do istniejącego issue zamiast zakładać nowe.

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

// Ile nazw tokenów zapamiętać i wypisać w jednej grupie. Webhook podaje tylko nazwy, wartości czyta /sync-design-system.
export const MAX_TOKEN_NAMES = 30;
// Części jednego Publish przychodzą w ciągu kilku minut. Issue młodsze niż to okno, od tej samej osoby, to ten sam Publish.
export const SAME_PUBLISH_MINUTES = 15;

const TOKEN_GROUPS = [
  ["nowe", "created_variables"],
  ["zmienione", "modified_variables"],
  ["usunięte", "deleted_variables"],
];
const MARKER = /<!-- figma-publish ([A-Za-z0-9+/=]+) -->/;

const esc = (s) => String(s ?? "").replace(/[|<>`]/g, (ch) => `\\${ch}`);
const isVariant = (name) => /^[^=,]+=/.test(name);

/** Webhook → stan issue: zestawy komponentów (warianty zgrupowane) i nazwy tokenów. `null`, gdy nic się nie zmieniło. */
export function summarize(figma, map, index) {
  const changed = [
    ...(figma.created_components ?? []).map((c) => ({ ...c, change: "nowy" })),
    ...(figma.modified_components ?? []).map((c) => ({ ...c, change: "zmieniony" })),
    ...(figma.deleted_components ?? []).map((c) => ({ ...c, change: "usunięty" })),
  ];
  const variables = {};
  for (const [label, field] of TOKEN_GROUPS) {
    const list = figma[field] ?? [];
    if (list.length)
      variables[label] = {
        count: list.length,
        names: list.slice(0, MAX_TOKEN_NAMES).map((v) => String(v.name ?? v.key).replace(/`/g, "")),
      };
  }
  if (changed.length === 0 && Object.keys(variables).length === 0) return null;

  const groups = new Map();
  let unknownVariants = 0;
  // Klucze zestawów z figma-map.json: komponent z kodu rozpoznamy nawet bez odpowiedzi z API Figmy.
  const byKey = new Map(map.components.filter((m) => m.componentSetKey).map((m) => [m.componentSetKey, m]));
  for (const c of changed) {
    const known = byKey.get(c.key);
    const info = index.get(c.key) ?? (known && { nodeId: known.figmaNodeId, name: known.name });
    // Wariant bez rozpoznanego zestawu (np. usunięty): nie ma sensownej nazwy, liczymy go zbiorczo.
    if (!info && isVariant(c.name)) {
      unknownVariants++;
      continue;
    }
    const id = info?.nodeId ?? `key:${c.key}`;
    const g = groups.get(id) ?? { id, name: info?.name ?? c.name, nodeId: info?.nodeId ?? null, variants: 0, changes: [] };
    if (isVariant(c.name)) g.variants++;
    if (!g.changes.includes(c.change)) g.changes.push(c.change);
    groups.set(id, g);
  }
  return {
    file_key: figma.file_key,
    file_name: figma.file_name,
    triggered_by: figma.triggered_by ?? "",
    description: figma.description ?? "",
    groups: [...groups.values()],
    variables,
    unknownVariants,
  };
}

/** Łączy stany dwóch części jednego Publish. */
export function mergeStates(a, b) {
  const groups = new Map(a.groups.map((g) => [g.id, { ...g, changes: [...g.changes] }]));
  for (const g of b.groups) {
    const prev = groups.get(g.id);
    if (!prev) groups.set(g.id, { ...g, changes: [...g.changes] });
    else {
      prev.variants += g.variants;
      for (const c of g.changes) if (!prev.changes.includes(c)) prev.changes.push(c);
    }
  }
  const variables = {};
  for (const [label] of TOKEN_GROUPS) {
    const x = a.variables[label];
    const y = b.variables[label];
    if (!x && !y) continue;
    variables[label] = {
      count: (x?.count ?? 0) + (y?.count ?? 0),
      names: [...new Set([...(x?.names ?? []), ...(y?.names ?? [])])].slice(0, MAX_TOKEN_NAMES),
    };
  }
  return {
    ...a,
    description: a.description || b.description,
    groups: [...groups.values()],
    variables,
    unknownVariants: a.unknownVariants + b.unknownVariants,
  };
}

/** Stan zapisany w treści issue albo `null` (np. issue sprzed 17.12.2026). */
export function readState(body) {
  const m = MARKER.exec(body ?? "");
  if (!m) return null;
  try {
    return JSON.parse(Buffer.from(m[1], "base64").toString("utf8"));
  } catch {
    return null;
  }
}

/** Czy otwarte issue pochodzi z tego samego Publish co `state` (ten sam plik i osoba, założone niedawno). */
export function samePublish(issue, state, now = Date.now()) {
  const prev = readState(issue.body);
  if (!prev) return false;
  const age = (now - new Date(issue.created_at).getTime()) / 60000;
  return prev.file_key === state.file_key && prev.triggered_by === state.triggered_by && age <= SAME_PUBLISH_MINUTES;
}

const mappedOf = (g, map) =>
  map.components.find((m) => (g.nodeId && m.figmaNodeId === g.nodeId) || m.name.toLowerCase() === String(g.name).toLowerCase());

function tokenSection(variables) {
  const groups = TOKEN_GROUPS.map(([label]) => [label, variables[label]]).filter(([, v]) => v);
  const total = groups.reduce((n, [, v]) => n + v.count, 0);
  const names = (v) => {
    const more = v.count - v.names.length;
    return v.names.map((n) => `\`${n}\``).join(", ") + (more > 0 ? ` i ${more} więcej` : "");
  };
  return [
    `### Tokeny (${total})`,
    ...groups.map(([label, v]) => `- ${label} (${v.count}): ${names(v)}`),
    "",
    "Webhook podaje tylko nazwy. Wartości `/sync-design-system` odczyta z Figmy, przed komponentami.",
    "",
  ];
}

/** Tytuł i treść issue ze stanu. `skip`: nic z kodu ani z tokenów, więc issue nie powstaje. */
export function render(state, map) {
  const all = state.groups.map((g) => {
    const mapped = mappedOf(g, map);
    const link = g.nodeId
      ? `https://www.figma.com/design/${state.file_key}/?node-id=${g.nodeId.replace(":", "-")}`
      : "";
    return { ...g, mapped, link };
  });
  const inCode = all.filter((g) => g.mapped);
  const others = all.filter((g) => !g.mapped);
  const hasTokens = Object.keys(state.variables).length > 0;

  const row = (g) =>
    `| ${esc(g.name)} | ${g.changes.join(", ")} | ${g.variants || "–"} | ${g.link ? `[otwórz](${g.link})` : "brak linku"} | ${g.mapped ? `\`${g.mapped.source}\`` : "brak w kodzie"} |`;
  const header = ["| Komponent | Zmiana | Warianty | Figma | Plik w kodzie |", "| --- | --- | --- | --- | --- |"];

  const body = [
    `**Publish biblioteki** w pliku ${esc(state.file_name)} przez ${esc(state.triggered_by) || "designera"}.`,
    "",
    `> ${esc(state.description) || "Brak opisu zmiany. Następnym razem dodaj opis przy Publish."}`,
    "",
    "### Komponenty w kodzie",
    ...(inCode.length ? [...header, ...inCode.map(row)] : ["Żaden komponent z `figma-map.json` się nie zmienił."]),
    "",
    ...(others.length
      ? [
          `<details><summary>Inne komponenty z tego Publish (${others.length}), których nie ma jeszcze w kodzie</summary>`,
          "",
          "Często są tu tylko dlatego, że używają zmienionych tokenów. Gdy któryś ma trafić do kodu: `/sync-design-system <link>`.",
          "",
          ...header,
          ...others.map(row),
          "",
          "</details>",
          "",
        ]
      : []),
    state.unknownVariants
      ? `Liczba wariantów w tabeli może być niepełna: Figma nie podała zestawu dla ${state.unknownVariants} wariantów.\n`
      : "",
    ...(hasTokens ? tokenSection(state.variables) : []),
    "### Do zrobienia (developer DS)",
    "Uruchom w Claude Code, w repo ds-storybook-pilot:",
    "```",
    "/sync-design-system",
    "```",
    "",
    "Bez linku komenda bierze wszystkie otwarte issue z Figmy. Tylko to jedno: dopisz po spacji link do tego issue.",
    "Issue zamknie się samo po merge'u, gdy wszystko z listy wyżej będzie zsynchronizowane.",
    "",
    `<!-- figma-publish ${Buffer.from(JSON.stringify(state)).toString("base64")} -->`,
  ].join("\n");

  const shown = [...inCode.map((g) => g.name), ...(hasTokens ? ["tokeny"] : [])];
  const title = shown.length
    ? `Zmieniono: ${shown.join(", ")}${others.length ? ` (+${others.length} spoza kodu)` : ""}`
    : "Zmieniono w Figmie";
  return {
    title: title.slice(0, 200),
    body,
    // Bez komponentów z kodu i bez tokenów nie ma czego synchronizować (np. Publish komponentów, których nie używamy).
    skip: inCode.length === 0 && !hasTokens,
    inCode: inCode.length,
    others: others.length,
    unknownVariants: state.unknownVariants,
  };
}

/** Buduje tytuł i treść issue z jednego webhooka. `index` to wynik fetchComponentIndex, `map` to figma-map.json. */
export function buildIssue(figma, map, index) {
  const state = summarize(figma, map, index);
  return state && render(state, map);
}

/**
 * Otwarte issue, które zamyka ten sync: tokeny /sync-design-system sprawdza zawsze, więc wystarczy,
 * że każdy komponent z kodu wymieniony w issue jest wśród zsynchronizowanych node'ów.
 */
export function closableIssues(issues, syncedNodeIds, map) {
  const synced = new Set(syncedNodeIds);
  return issues
    .filter((issue) => {
      const state = readState(issue.body);
      return state && state.groups.filter((g) => mappedOf(g, map)).every((g) => synced.has(g.nodeId));
    })
    .map((issue) => issue.number);
}

/** Numery issue z argumentów: `80`, `#80` albo link do issue na GitHubie. */
export function issueNumbers(args) {
  return args.map((arg) => {
    const m = /^#?(\d+)$/.exec(arg) ?? /\/issues\/(\d+)(?:[?#].*)?$/.exec(arg);
    if (!m) throw new Error(`To nie jest numer ani link do issue: ${arg}`);
    return Number(m[1]);
  });
}

const when = (iso) =>
  new Date(iso).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Lista issue do pokazania użytkownikowi i node'y komponentów z kodu, każdy raz. Bez issue: wszystkie komponenty z mapy. */
export function describeIssues(issues, map) {
  if (!issues.length)
    return [
      "Brak otwartych issue z Figmy. Do sprawdzenia: tokeny i wszystkie komponenty z kodu.",
      `Node'y: ${map.components.map((m) => m.figmaNodeId).filter(Boolean).join(" ")}`,
    ].join("\n");
  const nodes = new Map();
  const outside = new Set();
  const lines = [...issues]
    .sort((a, b) => a.number - b.number)
    .map((issue) => {
      const head = `- #${issue.number} (${when(issue.createdAt)})`;
      const state = readState(issue.body);
      if (!state) return `${head}: ${issue.title}. Bez zapisanej listy zmian, przeczytaj treść issue.`;
      const names = [];
      for (const g of state.groups) {
        const mapped = mappedOf(g, map);
        if (!mapped) outside.add(g.id);
        else {
          names.push(mapped.name + (g.changes.includes("usunięty") ? " (usunięty w Figmie)" : ""));
          nodes.set(mapped.figmaNodeId, mapped.name);
        }
      }
      const tokens = Object.values(state.variables).reduce((n, v) => n + v.count, 0);
      if (tokens) names.push(`tokeny: ${tokens}`);
      return `${head}: ${names.join(", ") || "nic z kodu"}${state.description ? `. Opis: ${state.description}` : ""}`;
    });
  return [
    `Otwarte issue z Figmy: ${issues.length}`,
    ...lines,
    `Do sprawdzenia: tokeny${nodes.size ? ` i komponenty (${nodes.size}): ${[...nodes.values()].join(", ")}` : ""}`,
    ...(outside.size ? [`Poza kodem, pomijam: ${outside.size}`] : []),
    `Node'y: ${[...nodes.keys()].join(" ") || "brak"}`,
  ].join("\n");
}
