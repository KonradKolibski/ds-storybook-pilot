// Zakładka „Kod komponentu” obok „Design”: cały plik komponentu i tabela tokenów (dane: parameters.componentCode).
// Manager Storybooka kompiluje JSX klasycznie (React.createElement), więc React musi być w zasięgu.
import React from 'react';
import { AddonPanel, SyntaxHighlighter } from 'storybook/internal/components';
import { addons, types, useParameter, useStorybookApi } from 'storybook/manager-api';
import { TokenTable, nameFromTitle, type ComponentCode } from './component-code-view';

const REPO = 'https://github.com/KonradKolibski/ds-storybook-pilot/blob/main/';

function Panel() {
  const all = useParameter<Record<string, ComponentCode>>('componentCode', {});
  const story = useStorybookApi().getCurrentStoryData();
  const code = story ? all[nameFromTitle(story.title)] : undefined;
  if (!code) return <p style={{ padding: 16 }}>Brak pliku komponentu dla tego story.</p>;
  return (
    <div style={{ padding: 16, display: 'grid', gap: 16 }}>
      <div>
        <strong>Tokeny</strong> w{' '}
        <a href={REPO + code.file} target="_blank" rel="noreferrer">
          {code.file}
        </a>
      </div>
      <TokenTable rows={code.rows} />
      <SyntaxHighlighter language="tsx" copyable bordered padded>
        {code.source}
      </SyntaxHighlighter>
    </div>
  );
}

addons.register('ds/component-code', () => {
  addons.add('ds/component-code/panel', {
    type: types.PANEL,
    title: 'Kod komponentu',
    render: ({ active }) => (
      <AddonPanel active={!!active}>
        <Panel />
      </AddonPanel>
    ),
  });
});
