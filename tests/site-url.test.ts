import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveSiteUrl } from '../src/app/lib/site-url';

test('アクセス先のホストとプロトコルからサイトのオリジンを組み立てる', () => {
  assert.equal(
    resolveSiteUrl(new Headers({ host: 'preview.pages.dev', 'x-forwarded-proto': 'https' }))?.origin,
    'https://preview.pages.dev',
  );
  assert.equal(
    resolveSiteUrl(new Headers({ host: 'localhost:3000', 'x-forwarded-proto': 'http' }))?.origin,
    'http://localhost:3000',
  );
  assert.equal(resolveSiteUrl(new Headers({ host: 'blog.example.com' }))?.origin, 'https://blog.example.com');
});

test('ホストがないか不正なときも例外を投げない', () => {
  for (const host of ['', 'invalid host', 'preview.example.com/path', 'user@preview.example.com', 'a.example,b.example']) {
    assert.equal(resolveSiteUrl(new Headers({ host })), undefined, host);
  }
  assert.equal(resolveSiteUrl(new Headers()), undefined);
});
