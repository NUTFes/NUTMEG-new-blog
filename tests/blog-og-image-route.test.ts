import assert from 'node:assert/strict';
import { test } from 'node:test';
import { serveBlogOgImageForArticle } from '../src/app/lib/blog-og-image';

const databaseId = 'blog-database';
const articleId = 'article-with-thumbnail';
const databaseUrl = `https://api.notion.com/v1/databases/${databaseId}/query`;

function blogPage(results: unknown[], nextCursor: string | null = null) {
  return Response.json({ object: 'list', results, has_more: nextCursor !== null, next_cursor: nextCursor });
}

test('画像ルートはブログ DB だけで記事を探し、サムネイルを配信する', async () => {
  const requests: string[] = [];
  const response = await serveBlogOgImageForArticle(articleId, null, {
    databaseId,
    fetcher: async (input, init) => {
      const url = String(input);
      requests.push(url);
      if (url === databaseUrl) {
        const { start_cursor: cursor } = JSON.parse(String(init?.body));
        if (!cursor) return blogPage([], 'next-blog-page');
        assert.equal(cursor, 'next-blog-page');
        return blogPage([{
          id: articleId,
          object: 'page',
          properties: {
            サムネ画像: {
              type: 'files',
              files: [{ type: 'file', file: { url: 'https://example.com/cover.png?signature=first' } }],
            },
          },
        }]);
      }
      assert.equal(new URL(url).hostname, 'www.notion.so');
      return new Response('縮小画像', { headers: { 'content-type': 'image/png' } });
    },
  });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '縮小画像');
  assert.deepEqual(requests.map((request) => new URL(request).hostname), [
    'api.notion.com', 'api.notion.com', 'www.notion.so',
  ]);
});

test('ブログ DB に記事がないときだけ 404 を返す', async () => {
  const response = await serveBlogOgImageForArticle(articleId, null, {
    databaseId,
    fetcher: async (input) => {
      assert.equal(String(input), databaseUrl);
      return blogPage([]);
    },
  });
  assert.equal(response.status, 404);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('ブログ DB の取得に失敗したら共通画像を案内し長期キャッシュしない', async () => {
  const response = await serveBlogOgImageForArticle(articleId, 'current-version', {
    databaseId,
    fetcher: async (input) => {
      assert.equal(String(input), databaseUrl);
      throw new Error('Notion の接続に失敗');
    },
  });
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/ogp.png');
  assert.equal(response.headers.get('cache-control'), 'no-store');
});
