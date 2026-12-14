import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../worker/src/index.ts';

const env = { FIGMA_PASSCODE: 'haslo', GITHUB_TOKEN: 'token', GITHUB_REPO: 'ktos/repo' };
const send = (body, method = 'POST') =>
  worker.fetch(new Request('https://worker.test', { method, body: method === 'POST' ? JSON.stringify(body) : undefined }), env);

test('Worker przekazuje Publish do GitHuba, a resztę odrzuca', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    return new Response(null, { status: 204 });
  });

  assert.equal((await send(null, 'GET')).status, 405);
  assert.equal((await send({ event_type: 'LIBRARY_PUBLISH', passcode: 'zle' })).status, 403);
  assert.equal(await (await send({ event_type: 'PING', passcode: 'haslo' })).text(), 'pong');
  assert.equal(calls.length, 0);

  const publish = { event_type: 'LIBRARY_PUBLISH', passcode: 'haslo', file_key: 'F', modified_components: [{ key: 'k', name: 'Size=md' }] };
  assert.equal((await send(publish)).status, 200);
  assert.equal(calls[0].url, 'https://api.github.com/repos/ktos/repo/dispatches');
  assert.equal(calls[0].body.event_type, 'figma-library-publish');
  assert.deepEqual(calls[0].body.client_payload.figma.modified_components, [{ key: 'k', name: 'Size=md' }]);
  assert.ok(!JSON.stringify(calls[0].body).includes('haslo'));
});
