import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveSiteUrl } from '../src/app/lib/site-url';

test('resolveSiteUrl uses the given http(s) URL', () => {
  assert.equal(
    resolveSiteUrl('https://develop.nutmeg-new-blog.pages.dev').href,
    'https://develop.nutmeg-new-blog.pages.dev/'
  );
  assert.equal(resolveSiteUrl(' http://localhost:3000 ').href, 'http://localhost:3000/');
});

// 読めない値でページの描画を止めない
test('resolveSiteUrl falls back to the production URL when the value is missing or unreadable', () => {
  for (const value of [undefined, '', '   ', 'blog.nutmeg.cloud', 'not a url', 'javascript:alert(1)']) {
    assert.equal(resolveSiteUrl(value).href, 'https://blog.nutmeg.cloud/', `value: ${JSON.stringify(value)}`);
  }
});
