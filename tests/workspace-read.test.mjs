import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareWorkspaceRead, readWorkspacePage, resetWorkspaceReads } from '../src/workspaceRead.mjs';

test('预读仅交给同一账户的下一次打开，版本不变时复用，更新后取回新图表', async t => {
  const url = '/api/library/board';
  let revision = 1;
  const calls = [];
  t.after(resetWorkspaceReads);
  t.mock.method(globalThis, 'fetch', async (path, {headers}) => {
    const version = headers['X-Board-Revision'];
    calls.push([path, headers['X-Workspace-Owner'], version]);
    return Response.json(version === String(revision)
      ? {revision, unchanged:true}
      : {revision, items:[{id: revision}]});
  });
  prepareWorkspaceRead('A', '/boards');
  prepareWorkspaceRead('A', '/boards');
  const first = await readWorkspacePage('A', url);
  assert.equal(calls.length, 1);
  assert.equal(await readWorkspacePage('A', url), first);
  revision++;
  assert.equal((await readWorkspacePage('A', url)).items[0].id, 2);
  prepareWorkspaceRead('A', '/boards');
  await readWorkspacePage('B', url);
  assert.deepEqual(calls.at(-1), [url,'B',undefined]);
  resetWorkspaceReads();
  await readWorkspacePage('B', url);
  assert.deepEqual(calls.at(-1), [url,'B',undefined]);
});

test('账户或关联数据变动时，废弃仍在传输中的预读', async t => {
  t.after(resetWorkspaceReads);
  let finish;
  t.mock.method(globalThis, 'fetch', () => new Promise(resolve => { finish = resolve; }));
  prepareWorkspaceRead('A', '/boards');
  const pending = readWorkspacePage('A', '/api/library/board');
  resetWorkspaceReads();
  finish(Response.json({revision:1, items:[]}));
  await assert.rejects(pending, {name:'AbortError'});
});
