import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getTitle } from '../src/app/lib/notion';

test('書式の変わり目で分かれたタイトルは、1 つにつなげて返す', () => {
  const title = getTitle({
    名前: { type: 'title', title: [{ plain_text: '技大祭' }, { plain_text: 'の準備' }] },
  });
  assert.equal(title, '技大祭の準備');
});

test('タイトルが空なら Untitled を返す', () => {
  assert.equal(getTitle({ 名前: { type: 'title', title: [] } }), 'Untitled');
});
