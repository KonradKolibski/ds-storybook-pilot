import type { ReactNode } from 'react';

// Tylko do stories (nie trafia do paczki): podpisana tabela wariant × stan.
export type State<P> = {
  name: string;
  /** Stan wymuszony na stałe przez storybook-addon-pseudo-states. */
  pseudo?: 'hover' | 'focus';
  props?: P;
};

/** Parametry story potrzebne, żeby kolumny z `pseudo` pokazały stan. */
export const statesParameters = {
  pseudo: { hover: '[data-pseudo="hover"] *', focusVisible: '[data-pseudo="focus"] *' },
};

type StateTableProps<R extends string, P> = {
  rows: readonly R[];
  states: readonly State<P>[];
  children: (row: R, props: P | undefined) => ReactNode;
};

export function StateTable<R extends string, P>({ rows, states, children }: StateTableProps<R, P>) {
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
                {children(row, props)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
