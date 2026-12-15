/* global figma -- skrypt działa we wtyczce Figmy (use_figma), nie w Node */
// Zrzut zestawu wariantów z Figmy do porównania z poprzednim stanem (figma-snapshots/<Nazwa>.json).
// Uruchamia go agent przez Figma MCP `use_figma` (tylko odczyt), po podmianie __NODE_ID__ na node zestawu.
// Plan Professional nie ma Variables REST API, dlatego zrzut robimy wtyczką, a nie w GitHub Actions.
// Wynik (zwarty, żeby zmieścić się w limicie odpowiedzi i dać się czytać w PR):
//   { variants: [nazwy wariantów], props: { "<właściwość>": { "<wartość>": "wszystkie Size=Large; <nazwa wariantu>; …" } } }
// Właściwości: wh, pad, gap, rad, minH, fill, stroke, sw, op, fx, txt, font, deco oraz parts.<element>
// („x y szer wys wypełnienie obrys radius krycie” albo „ukryty szer x wys” dla każdego elementu w środku wariantu).
// Najczęstsza wartość właściwości ma opis „pozostałe”: dotyczy wariantów, których nie ma przy innych wartościach.
// Rozwija go i porównuje scripts/figma-diff.mjs.
const set = await figma.getNodeByIdAsync("__NODE_ID__");
const names = {};
async function vn(id) {
  if (!id) return null;
  if (!(id in names))
    names[id] = (await figma.variables.getVariableByIdAsync(id))?.name ?? id;
  return names[id];
}
async function paints(ps) {
  if (!ps || ps === figma.mixed) return String(ps);
  const out = [];
  for (const p of ps) {
    if (p.visible === false) continue;
    let s = p.type;
    if (p.boundVariables?.color)
      s += ":" + (await vn(p.boundVariables.color.id));
    else if (p.color)
      s +=
        ":" +
        [p.color.r, p.color.g, p.color.b]
          .map((x) => Math.round(x * 255))
          .join(",");
    if (p.opacity !== undefined && p.opacity !== 1)
      s += "@" + p.opacity.toFixed(2);
    if (p.gradientStops) {
      const stops = [];
      for (const g of p.gradientStops)
        stops.push(
          g.boundVariables?.color
            ? await vn(g.boundVariables.color.id)
            : Math.round(g.color.a * 100),
        );
      s += "[" + stops.join("|") + "]";
    }
    out.push(s);
  }
  return out.join(" + ");
}
async function bound(n, k) {
  const b = n.boundVariables?.[k];
  if (!b) return n[k] ?? null;
  return vn(Array.isArray(b) ? b[0]?.id : b.id);
}
// Elementy w środku wariantu (ikony, tło, kółko przełącznika): nazwa → pozycja, rozmiar, kolor, widoczność.
// Do wnętrza instancji (np. ikon) nie schodzimy: liczy się, czy ikona jest i jaka ma wielkość.
async function parts(node, prefix) {
  const out = {};
  for (const n of node.children ?? []) {
    if (n.name === "Hit area" || n.type === "TEXT") continue;
    const key = prefix + n.name;
    // Ukryty element (np. ikona wyłączona przełącznikiem w Figmie): liczy się tylko jego rozmiar.
    out[key] = n.visible
      ? [
          Math.round(n.x),
          Math.round(n.y),
          Math.round(n.width),
          Math.round(n.height),
          await paints(n.fills),
          await paints(n.strokes),
          "cornerRadius" in n ? await bound(n, "topLeftRadius") : "",
          Math.round(n.opacity * 100) / 100,
        ].join(" ")
      : `ukryty ${Math.round(n.width)}x${Math.round(n.height)}`;
    if (n.type === "FRAME" || n.type === "GROUP")
      Object.assign(out, await parts(n, key + " / "));
  }
  return out;
}
const rows = {};
for (const c of set.children) {
  const t = c.findOne((n) => n.type === "TEXT");
  rows[c.name] = {
    wh: Math.round(c.width) + "x" + Math.round(c.height),
    pad: [
      await bound(c, "paddingTop"),
      await bound(c, "paddingRight"),
      await bound(c, "paddingBottom"),
      await bound(c, "paddingLeft"),
    ].join("/"),
    gap: await bound(c, "itemSpacing"),
    rad: await bound(c, "topLeftRadius"),
    minH: await bound(c, "minHeight"),
    fill: await paints(c.fills),
    stroke: await paints(c.strokes),
    sw: c.strokeWeight === figma.mixed ? "mixed" : c.strokeWeight,
    op: Math.round(c.opacity * 100) / 100,
    fx: (c.effects ?? [])
      .filter((e) => e.visible !== false)
      .map((e) =>
        [
          e.type,
          e.spread ?? "",
          e.radius ?? "",
          e.boundVariables?.color ? "v" : "",
        ].join(":"),
      )
      .join(","),
    txt: t ? await paints(t.fills) : null,
    font: t
      ? `${t.fontName === figma.mixed ? "mixed" : t.fontName.style} ${String(t.fontSize)}/${t.lineHeight === figma.mixed ? "mixed" : (t.lineHeight.value ?? "auto")}`
      : null,
    deco: t ? String(t.textDecoration) : null,
    parts: await parts(c, ""),
  };
}
// Kompresja: dla każdej właściwości wartość → warianty, które ją mają.
const all = Object.keys(rows);
const pairs = (n) => n.split(", ").map((kv) => kv.split("="));
function describe(list) {
  const picked = new Set(list);
  const out = [];
  const groups = {};
  for (const n of all)
    for (const [k, v] of pairs(n)) (groups[`${k}=${v}`] ??= []).push(n);
  for (const [kv, members] of Object.entries(groups)) {
    if (members.length > 1 && members.every((m) => picked.has(m))) {
      out.push(`wszystkie ${kv}`);
      members.forEach((m) => picked.delete(m));
    }
  }
  return [...out, ...picked].join("; ");
}
const props = {};
for (const n of all) {
  const { parts: inner, ...top } = rows[n];
  const flat = {
    ...top,
    ...Object.fromEntries(
      Object.entries(inner).map(([k, v]) => [`parts.${k}`, v]),
    ),
  };
  for (const [k, v] of Object.entries(flat))
    ((props[k] ??= {})[String(v ?? "")] ??= []).push(n);
}
for (const k of Object.keys(props)) {
  const values = Object.keys(props[k]);
  const most = values.reduce((a, b) =>
    props[k][b].length > props[k][a].length ? b : a,
  );
  for (const v of values)
    props[k][v] = v === most ? "pozostałe" : describe(props[k][v]);
}
return { variants: all, props };
