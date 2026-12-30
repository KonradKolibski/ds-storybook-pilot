/* global figma, __TARGETS__ -- skrypt działa we wtyczce Figmy (use_figma), nie w Node */
// Zrzuty komponentów z Figmy do porównania z poprzednim stanem (figma-snapshots/<Nazwa>.json). Tylko odczyt.
// Nie wklejaj tego pliku wprost: `node scripts/figma-snapshots.mjs script <node…>` wstawia w miejsce __TARGETS__ odciski
// zapisanych zrzutów i wypisuje skrócony kod dla use_figma. Jedno wywołanie sprawdza wszystkie komponenty naraz,
// a z Figmy wracają tylko właściwości, które się zmieniły.
// Zrzut: { variants: [nazwy wariantów], props: { "<właściwość>": { "<wartość>": "wszystkie Size=Large; <wariant>; …" } } }
// Właściwości: wh, dir, pad, gap, rad, minH, fill, stroke, sw, op, fx, def.<właściwość komponentu> oraz parts.<element>
// dla każdego elementu w środku wariantu: ramki, ikony i wszystkie teksty, także ukryte. Element ma osobno położenie
// (parts.<element>), .kolor, .font i .komponent (która to ikona): krótszy opis i od razu widać, co się zmieniło.
// Najczęstsza wartość właściwości ma opis „pozostałe”. Rozwija go i porównuje scripts/figma-diff.mjs.

// { "<node>": ["<odcisk właściwości>", …] }, pusta lista = nowy komponent.
const TARGETS = __TARGETS__;
// Znaków w odpowiedzi, reszta komponentów wraca jako `later`.
const LIMIT = 16000;

// HASH-START (tę funkcję testuje scripts/figma-snapshots.test.mjs)
const hash = (s) => {
  let x = 0x811c9dc5;
  for (const c of s) {
    x ^= c.codePointAt(0);
    x = Math.imul(x, 16777619) >>> 0;
  }
  return x.toString(36);
};
const propHash = (k, v) => hash(k + '\u0001' + JSON.stringify(v));
// HASH-END

const names = {};
const varName = async (id) => (names[id] ??= (await figma.variables.getVariableByIdAsync(id))?.name ?? id);
const styles = {};
const styleName = async (id) => (styles[id] ??= (await figma.getStyleByIdAsync(id))?.name ?? id);
const round = (n) => (typeof n === 'number' ? Math.round(n * 100) / 100 : n);

async function paints(ps) {
  if (!ps || ps === figma.mixed) return ps ? 'mixed' : '';
  const out = [];
  for (const p of ps) {
    if (p.visible === false) continue;
    let s = p.type;
    if (p.boundVariables?.color) s += ':' + (await varName(p.boundVariables.color.id));
    else if (p.color) s += ':' + [p.color.r, p.color.g, p.color.b].map((x) => Math.round(x * 255)).join(',');
    if (p.opacity !== undefined && p.opacity !== 1) s += '@' + p.opacity.toFixed(2);
    if (p.gradientStops) {
      const stops = [];
      for (const g of p.gradientStops) stops.push(g.boundVariables?.color ? await varName(g.boundVariables.color.id) : Math.round(g.color.a * 100));
      s += '[' + stops.join('|') + ']';
    }
    out.push(s);
  }
  return out.join(' + ');
}

// Wartość albo nazwa zmiennej, do której jest podpięta.
async function bound(n, k) {
  const b = n.boundVariables?.[k];
  if (!b) return n[k] === figma.mixed ? 'mixed' : (round(n[k]) ?? null);
  return varName(Array.isArray(b) ? b[0]?.id : b.id);
}
const padding = async (n) => [await bound(n, 'paddingTop'), await bound(n, 'paddingRight'), await bound(n, 'paddingBottom'), await bound(n, 'paddingLeft')].join('/');

async function text(t) {
  const mixed = (v, f) => (v === figma.mixed ? 'mixed' : f(v));
  const out = [mixed(t.fontName, (f) => `${f.family} ${f.style}`)];
  out.push(mixed(t.fontSize, String) + '/' + mixed(t.lineHeight, (l) => (l.value === undefined ? 'auto' : round(l.value) + (l.unit === 'PERCENT' ? '%' : ''))));
  const ls = mixed(t.letterSpacing, (l) => (l.value ? 'ls ' + round(l.value) + (l.unit === 'PERCENT' ? '%' : '') : ''));
  if (ls) out.push(ls);
  if (t.textDecoration !== 'NONE') out.push(mixed(t.textDecoration, String));
  if (t.textStyleId) out.push('styl ' + mixed(t.textStyleId, () => '') + (t.textStyleId === figma.mixed ? '' : await styleName(t.textStyleId)));
  return out.join(' ');
}

// Ikona albo zagnieżdżony komponent: zapisujemy, który to komponent i jakie kolory nadpisuje ten wariant. Reszta wnętrza
// należy do tamtego komponentu.
async function instanceColors(n) {
  const colors = new Set();
  for (const o of n.overrides) {
    const f = o.overriddenFields.filter((x) => x === 'fills' || x === 'strokes');
    if (!f.length || o.id === n.id) continue;
    const child = await figma.getNodeByIdAsync(o.id);
    if (child) for (const x of f) colors.add(await paints(child[x]));
  }
  colors.delete('');
  return [...colors].join(', ');
}
async function mainName(n) {
  const main = await n.getMainComponentAsync();
  return (main?.parent?.type === 'COMPONENT_SET' ? main.parent.name + ' / ' : '') + (main?.name ?? '?');
}

async function parts(node, prefix, out) {
  const used = {};
  for (const n of node.children ?? []) {
    if (n.name === 'Hit area') continue;
    // Nazwa warstwy tekstu bywa jego treścią, a treść przykładu nie jest zmianą komponentu.
    let name = n.type === 'TEXT' && n.autoRename ? 'tekst' : n.name;
    used[name] = (used[name] ?? 0) + 1;
    if (used[name] > 1) name += ` (${used[name]})`;
    const key = prefix + name;
    const isInstance = n.type === 'INSTANCE';
    const size = [Math.round(n.width), Math.round(n.height)];
    const place = [n.visible ? [Math.round(n.x), Math.round(n.y), ...size].join(' ') : `ukryty ${size.join('x')}`];
    const rad = 'topLeftRadius' in n ? await bound(n, 'topLeftRadius') : 0;
    if (rad) place.push('rad ' + rad);
    if (n.layoutMode && n.layoutMode !== 'NONE' && !isInstance) place.push(`pad ${await padding(n)} gap ${await bound(n, 'itemSpacing')}`);
    const stroke = await paints(n.strokes);
    const color = [await paints(n.fills), stroke && 'obrys ' + stroke, n.opacity !== 1 && 'op ' + (await bound(n, 'opacity')), isInstance && (await instanceColors(n))];
    const put = (suffix, v) => v && (out['parts.' + key + suffix] = v);
    put('', place.join(' '));
    put('.kolor', color.filter(Boolean).join(' '));
    if (n.type === 'TEXT') put('.font', await text(n));
    if (isInstance) put('.komponent', await mainName(n));
    else await parts(n, key + ' / ', out);
  }
}

async function row(c) {
  const fx = [];
  for (const e of c.effects ?? []) {
    if (e.visible === false) continue;
    const color = e.boundVariables?.color ? await varName(e.boundVariables.color.id) : e.color ? round(e.color.a) : '';
    fx.push([e.type, e.offset ? `${e.offset.x},${e.offset.y}` : '', e.radius ?? '', e.spread ?? '', color].join(':'));
  }
  const out = {
    wh: Math.round(c.width) + 'x' + Math.round(c.height),
    dir: [c.layoutMode, c.primaryAxisAlignItems, c.counterAxisAlignItems].join(' '),
    pad: await padding(c),
    gap: await bound(c, 'itemSpacing'),
    rad: await bound(c, 'topLeftRadius'),
    minH: await bound(c, 'minHeight'),
    fill: await paints(c.fills),
    stroke: await paints(c.strokes),
    sw: await bound(c, 'strokeTopWeight'),
    op: await bound(c, 'opacity'),
    fx: fx.join(','),
  };
  await parts(c, '', out);
  return out;
}

// Dla każdej właściwości wartość → warianty, które ją mają.
function compress(rows) {
  const all = Object.keys(rows);
  const groups = {};
  // Najpierw jedna cecha („Size=Large”), potem pary („Size=Large, Variant=Link”): Button ma 144 warianty.
  const add = (k, n) => (groups[k] ??= []).push(n);
  for (const n of all) for (const kv of n.split(', ')) add(kv, n);
  for (const n of all) n.split(', ').forEach((a, i, kvs) => kvs.slice(i + 1).forEach((b) => add(`${a}, ${b}`, n)));
  const describe = (list) => {
    const picked = new Set(list);
    const out = [];
    for (const [kv, members] of Object.entries(groups)) {
      if (members.length > 1 && members.every((m) => picked.has(m))) {
        out.push(`wszystkie ${kv}`);
        members.forEach((m) => picked.delete(m));
      }
    }
    return [...out, ...picked].join('; ');
  };
  const props = {};
  for (const k of new Set(all.flatMap((n) => Object.keys(rows[n])))) {
    props[k] = {};
    // Element, którego wariant nie ma, dostaje „brak”: inaczej „pozostałe” obejmowałoby też takie warianty.
    for (const n of all) (props[k][String(rows[n][k] ?? (k in rows[n] ? '' : 'brak'))] ??= []).push(n);
    const values = Object.keys(props[k]);
    const most = values.reduce((a, b) => (props[k][b].length > props[k][a].length ? b : a));
    for (const v of values) props[k][v] = v === most ? 'pozostałe' : describe(props[k][v]);
  }
  return props;
}

const result = {};
let used = 0;
for (const [id, known] of Object.entries(TARGETS)) {
  const root = await figma.getNodeByIdAsync(id);
  if (!root || (root.type !== 'COMPONENT_SET' && root.type !== 'COMPONENT')) {
    result[id] = { missing: true };
    continue;
  }
  const isSet = root.type === 'COMPONENT_SET';
  const rows = {};
  for (const c of isSet ? root.children : [root]) rows[isSet ? c.name : 'Komponent'] = await row(c);
  const defs = root.componentPropertyDefinitions;
  for (const k of Object.keys(defs)) {
    if (defs[k].type === 'VARIANT') continue;
    for (const n of Object.keys(rows)) rows[n]['def.' + k.split('#')[0]] = defs[k].type;
  }
  const variants = Object.keys(rows);
  const props = compress(rows);
  const old = new Set(known);
  const r = {};
  for (const [k, v] of [['variants', variants], ...Object.entries(props)]) {
    const h = propHash(k, v);
    if (old.delete(h)) continue;
    if (k === 'variants') r.variants = v;
    else (r.props ??= {})[k] = v;
  }
  if (old.size) r.gone = [...old];
  // Nieopublikowana praca: skrypt widzi bieżący plik, nie wersję z ostatniego Publish.
  // Status ma cały zestaw. Pojedyncze warianty mają zawsze UNPUBLISHED, więc ich nie sprawdzamy.
  if ((await root.getPublishStatusAsync()) !== 'CURRENT') r.draft = true;
  const size = JSON.stringify(r).length;
  if (used && used + size > LIMIT) result[id] = { later: true };
  else {
    result[id] = r;
    used += size;
  }
}
return result;
