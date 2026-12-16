import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getBlogOgImagePath, serveBlogOgImage } from '../src/app/lib/blog-og-image';
import type { BlogPost } from '../src/app/types/blog';

const fileUrl = 'https://prod-files-secure.s3.us-west-2.amazonaws.com/workspace/file-a/image.png';
const post = {
  id: '43241f19-2063-801b-9f0a-c22f32b2454e',
  thumbnail: { url: `${fileUrl}?X-Amz-Signature=first`, type: 'file' },
} satisfies Pick<BlogPost, 'id' | 'thumbnail'>;

function image(body: string) {
  return new Response(body, { headers: { 'content-type': 'image/png' } });
}

function versionOf(path: string): string | null {
  return new URL(path, 'https://preview.example.com').searchParams.get('v');
}

test('同じファイルの署名が変わっても OGP 画像 URL は変わらない', async () => {
  const first = await getBlogOgImagePath(post);
  const renewed = await getBlogOgImagePath({
    ...post, thumbnail: { ...post.thumbnail, url: `${fileUrl}?X-Amz-Signature=renewed` },
  });
  assert.ok(versionOf(first));
  assert.equal(renewed, first);
});

test('サムネイルを別のファイルに差し替えると OGP 画像 URL が変わる', async () => {
  const first = await getBlogOgImagePath(post);
  const replaced = await getBlogOgImagePath({
    ...post, thumbnail: { ...post.thumbnail, url: post.thumbnail.url.replace('file-a', 'file-b') },
  });
  assert.notEqual(replaced, first);
});

test('縮小版を返し、現在のファイルのバージョンが指定されたときに長期キャッシュする', async () => {
  const version = versionOf(await getBlogOgImagePath(post));
  for (const expectedVersion of [version, 'old', null]) {
    const result = await serveBlogOgImage(post, expectedVersion, async (input) => {
      const upstream = new URL(String(input));
      assert.equal(upstream.origin, 'https://www.notion.so');
      assert.equal(decodeURIComponent(upstream.pathname), `/image/${fileUrl}`);
      assert.equal(upstream.searchParams.get('table'), 'block');
      assert.equal(upstream.searchParams.get('id'), post.id);
      assert.equal(upstream.searchParams.get('width'), '1200');
      assert.equal(upstream.searchParams.get('cache'), 'v2');
      return image('縮小版');
    });
    assert.equal(result.status, 200);
    assert.equal(await result.text(), '縮小版');
    assert.equal(result.headers.get('cache-control'), expectedVersion === version ? 'public, max-age=31536000, immutable' : 'no-store');
  }
});

test('外部サムネイルを取得するときはクエリを保つ', async () => {
  const url = 'https://cdn.example.com/image.png?size=large&variant=cover';
  const external = { ...post, thumbnail: { url, type: 'external' } } as const;
  const result = await serveBlogOgImage(external, null, async (input) => {
    const upstream = new URL(String(input));
    assert.equal(decodeURIComponent(upstream.pathname), `/image/${url}`);
    return image('外部サムネイル');
  });
  assert.equal(await result.text(), '外部サムネイル');
  assert.notEqual(
    await getBlogOgImagePath(external),
    await getBlogOgImagePath({ ...external, thumbnail: { ...external.thumbnail, url: url.replace('large', 'small') } }),
  );
});

test('縮小版の取得に失敗したときは公式 URL の画像を長期キャッシュせず返す', async () => {
  const failures = [
    () => new Response(null, { status: 404 }),
    () => new Response(null, { status: 503 }),
    () => new Response('not an image', { headers: { 'content-type': 'text/html' } }),
    () => { throw new Error('network error'); },
  ];
  const version = versionOf(await getBlogOgImagePath(post));
  for (const fail of failures) {
    const result = await serveBlogOgImage(post, version, async (input) => {
      if (new URL(String(input)).hostname === 'www.notion.so') return fail();
      assert.equal(String(input), post.thumbnail.url);
      return image('公式 URL の画像');
    });
    assert.equal(result.status, 200);
    assert.equal(result.headers.get('content-type'), 'image/png');
    assert.equal(result.headers.get('cache-control'), 'no-store');
    assert.equal(await result.text(), '公式 URL の画像');
  }
});

test('どちらの取得先も失敗したときは共通画像を案内する', async () => {
  const calls: string[] = [];
  const result = await serveBlogOgImage(post, null, async (input) => {
    calls.push(String(input));
    return new Response(null, { status: 403 });
  });
  assert.equal(calls.length, 2);
  assert.equal(result.status, 302);
  assert.equal(result.headers.get('location'), '/ogp.png');
  assert.equal(result.headers.get('cache-control'), 'no-store');
});

test('記事がないときは画像を取得せず 404 を返す', async () => {
  const result = await serveBlogOgImage(undefined, null, async () => assert.fail('画像を取得した'));
  assert.equal(result.status, 404);
  assert.equal(result.headers.get('cache-control'), 'no-store');
});
