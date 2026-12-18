// Wspólne dla zakładki „Kod komponentu” (manager) i bloku na stronie Docs (preview). Bez importów z Vite.
// Manager Storybooka kompiluje JSX klasycznie (React.createElement), więc React musi być w zasięgu.
import React from 'react';

export type TokenRow = {
  variable: string;
  css: string;
  figma: string | null;
  light: string;
  dark: string;
  classes: string[];
};
export type ComponentCode = { file: string; source: string; rows: TokenRow[] };

export const nameFromTitle = (title: string) => title.split('/').at(-1) ?? title;

const swatch = (value: string) =>
  /^(#|rgb)/.test(value) ? (
    <span
      style={{
        display: 'inline-block',
        width: 12,
        height: 12,
        marginRight: 6,
        verticalAlign: 'middle',
        borderRadius: 3,
        border: '1px solid rgba(0,0,0,.2)',
        background: value,
      }}
    />
  ) : null;

export function TokenTable({ rows }: { rows: TokenRow[] }) {
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
      <thead>
        <tr>
          {['Klasa w kodzie', 'Zmienna w Figmie', 'Light', 'Dark'].map((h) => (
            <th
              key={h}
              style={{ textAlign: 'left', padding: '6px 8px', borderBottom: '1px solid rgba(128,128,128,.4)' }}
            >
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.variable}>
            <td style={{ padding: '6px 8px', borderBottom: '1px solid rgba(128,128,128,.2)' }}>
              <code>{r.classes.join(', ')}</code>
            </td>
            <td style={{ padding: '6px 8px', borderBottom: '1px solid rgba(128,128,128,.2)' }}>{r.figma ?? '–'}</td>
            <td style={{ padding: '6px 8px', borderBottom: '1px solid rgba(128,128,128,.2)' }}>
              {swatch(r.light)}
              {r.light}
            </td>
            <td style={{ padding: '6px 8px', borderBottom: '1px solid rgba(128,128,128,.2)' }}>
              {swatch(r.dark)}
              {r.dark}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
