import test from 'node:test';
import assert from 'node:assert/strict';
import { planSync, mergePiles, samePiles } from '../src/lib/sync.js';

const local = { être: 'always', avoir: 'dont', aller: 'sometimes' };
const server = { être: 'dont', faire: 'always' };

test('anonymous progress: verbs the account lacks are offered; conflicts are not', () => {
  const { extra } = planSync({ local, server, owner: null, sub: 'S' });
  assert.deepEqual(extra, { avoir: 'dont', aller: 'sometimes' }); // "être" exists on the server, so it is not offered
});

test('progress that already belongs to this account: offline edits are offered too', () => {
  const { extra } = planSync({ local, server, owner: 'S', sub: 'S' });
  assert.deepEqual(extra, { avoir: 'dont', aller: 'sometimes' });
});

test("progress that belongs to a DIFFERENT account is never offered (shared computer)", () => {
  const { extra } = planSync({ local, server, owner: 'someone-else', sub: 'S' });
  assert.deepEqual(extra, {});
});

test('nothing to offer when the account already has everything', () => {
  assert.deepEqual(planSync({ local: { être: 'dont' }, server, owner: null, sub: 'S' }).extra, {});
});

test('merge: the server wins when both have a verb', () => {
  assert.deepEqual(mergePiles(server, { être: 'always', avoir: 'dont' }), { être: 'dont', faire: 'always', avoir: 'dont' });
});

test('samePiles', () => {
  assert.equal(samePiles({ a: 'dont' }, { a: 'dont' }), true);
  assert.equal(samePiles({ a: 'dont' }, { a: 'always' }), false);
  assert.equal(samePiles({ a: 'dont' }, { a: 'dont', b: 'dont' }), false);
  assert.equal(samePiles({}, {}), true);
});
