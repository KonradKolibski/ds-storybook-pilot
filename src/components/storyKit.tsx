import type { ReactNode } from 'react';

// Tylko do stories (nie trafia do paczki).
// Nazwy są małą literą i nie używamy ich jako <Tag />: Storybook dopisuje do zakładki Code import
// z paczki dla każdego komponentu użytego w pliku stories, a tych rzeczy w paczce nie ma.

/** Domyślna ikona z Figmy dla „Left icon” i „Right icon”. */
export const placeholderIcon = (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M2 12C2.36819 12 2.66667 12.2985 2.66667 12.6667C2.66667 12.8435 2.73695 13.013 2.86198 13.138C2.987 13.263 3.15652 13.3333 3.33333 13.3333C3.70152 13.3333 4 13.6318 4 14C4 14.3682 3.70152 14.6667 3.33333 14.6667C2.8029 14.6667 2.29434 14.4558 1.91927 14.0807C1.5442 13.7057 1.33333 13.1971 1.33333 12.6667C1.33333 12.2985 1.63181 12 2 12ZM6.66667 13.3333C7.03486 13.3333 7.33333 13.6318 7.33333 14C7.33333 14.3682 7.03486 14.6667 6.66667 14.6667H6C5.63181 14.6667 5.33333 14.3682 5.33333 14C5.33333 13.6318 5.63181 13.3333 6 13.3333H6.66667ZM10 13.3333C10.3682 13.3333 10.6667 13.6318 10.6667 14C10.6667 14.3682 10.3682 14.6667 10 14.6667H9.33333C8.96514 14.6667 8.66667 14.3682 8.66667 14C8.66667 13.6318 8.96514 13.3333 9.33333 13.3333H10ZM14 12C14.3682 12 14.6667 12.2985 14.6667 12.6667C14.6667 13.1971 14.4558 13.7057 14.0807 14.0807C13.7057 14.4558 13.1971 14.6667 12.6667 14.6667C12.2985 14.6667 12 14.3682 12 14C12 13.6318 12.2985 13.3333 12.6667 13.3333C12.8435 13.3333 13.013 13.263 13.138 13.138C13.263 13.013 13.3333 12.8435 13.3333 12.6667C13.3333 12.2985 13.6318 12 14 12ZM2 8.66667C2.36819 8.66667 2.66667 8.96514 2.66667 9.33333V10C2.66667 10.3682 2.36819 10.6667 2 10.6667C1.63181 10.6667 1.33333 10.3682 1.33333 10V9.33333C1.33333 8.96514 1.63181 8.66667 2 8.66667ZM14 8.66667C14.3682 8.66667 14.6667 8.96514 14.6667 9.33333V10C14.6667 10.3682 14.3682 10.6667 14 10.6667C13.6318 10.6667 13.3333 10.3682 13.3333 10V9.33333C13.3333 8.96514 13.6318 8.66667 14 8.66667ZM2 5.33333C2.36819 5.33333 2.66667 5.63181 2.66667 6V6.66667C2.66667 7.03486 2.36819 7.33333 2 7.33333C1.63181 7.33333 1.33333 7.03486 1.33333 6.66667V6C1.33333 5.63181 1.63181 5.33333 2 5.33333ZM14 5.33333C14.3682 5.33333 14.6667 5.63181 14.6667 6V6.66667C14.6667 7.03486 14.3682 7.33333 14 7.33333C13.6318 7.33333 13.3333 7.03486 13.3333 6.66667V6C13.3333 5.63181 13.6318 5.33333 14 5.33333ZM3.33333 1.33333C3.70152 1.33333 4 1.63181 4 2C4 2.36819 3.70152 2.66667 3.33333 2.66667C3.15652 2.66667 2.987 2.73695 2.86198 2.86198C2.73695 2.987 2.66667 3.15652 2.66667 3.33333C2.66667 3.70152 2.36819 4 2 4C1.63181 4 1.33333 3.70152 1.33333 3.33333C1.33333 2.8029 1.5442 2.29434 1.91927 1.91927C2.29434 1.5442 2.8029 1.33333 3.33333 1.33333ZM12.6667 1.33333C13.1971 1.33333 13.7057 1.5442 14.0807 1.91927C14.4558 2.29434 14.6667 2.8029 14.6667 3.33333C14.6667 3.70152 14.3682 4 14 4C13.6318 4 13.3333 3.70152 13.3333 3.33333C13.3333 3.15652 13.263 2.987 13.138 2.86198C13.013 2.73695 12.8435 2.66667 12.6667 2.66667C12.2985 2.66667 12 2.36819 12 2C12 1.63181 12.2985 1.33333 12.6667 1.33333ZM6.66667 1.33333C7.03486 1.33333 7.33333 1.63181 7.33333 2C7.33333 2.36819 7.03486 2.66667 6.66667 2.66667H6C5.63181 2.66667 5.33333 2.36819 5.33333 2C5.33333 1.63181 5.63181 1.33333 6 1.33333H6.66667ZM10 1.33333C10.3682 1.33333 10.6667 1.63181 10.6667 2C10.6667 2.36819 10.3682 2.66667 10 2.66667H9.33333C8.96514 2.66667 8.66667 2.36819 8.66667 2C8.66667 1.63181 8.96514 1.33333 9.33333 1.33333H10Z" />
  </svg>
);

export type State<P> = {
  name: string;
  /** Stan wymuszony na stałe przez storybook-addon-pseudo-states. */
  pseudo?: 'hover' | 'focus';
  props?: P;
};

/** Kod w zakładce Code i w Docs: gotowy do skopiowania, bez pomocniczego kodu ze stories. */
export const codeExample = (...lines: string[]) => ({
  docs: { source: { code: lines.join('\n'), language: 'tsx' } },
});

/** Parametry story potrzebne, żeby kolumny z `pseudo` pokazały stan. */
export const statesParameters = {
  pseudo: { hover: '[data-pseudo="hover"] *', focusVisible: '[data-pseudo="focus"] *' },
};

type StateTableOptions<R extends string, P> = {
  rows: readonly R[];
  states: readonly State<P>[];
  render: (row: R, props: P | undefined) => ReactNode;
};

/** Podpisana tabela, np. wariant × stan. */
export function stateTable<R extends string, P>({ rows, states, render }: StateTableOptions<R, P>) {
  return (
    <table className="border-separate border-spacing-md text-left font-body text-small">
      <thead>
        <tr>
          <td />
          {states.map(({ name }) => (
            <th key={name} scope="col" className="font-regular">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row}>
            <th scope="row" className="font-regular">
              {row}
            </th>
            {states.map(({ name, pseudo, props }) => (
              <td key={name} data-pseudo={pseudo}>
                {render(row, props)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
