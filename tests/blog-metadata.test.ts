import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getBlogPostMetadata } from '../src/app/lib/blog-metadata';
import { SITE_DESCRIPTION, siteOpenGraph } from '../src/app/lib/site-metadata';
import type { BlogPost } from '../src/app/types/blog';

const post: BlogPost = {
  id: '43241f19-2063-801b-9f0a-c22f32b2454e',
  title: '技大祭の準備',
  summary: '開催に向けて、各チームの活動を紹介します。',
  thumbnail: {
    url: 'https://prod-files-secure.s3.us-west-2.amazonaws.com/workspace/file-a/image.png?X-Amz-Signature=first',
    type: 'file',
  },
  publishedAt: '2026-12-16',
  tags: ['技大祭', '活動報告'],
  author: '太郎',
};

test('記事タイトルをカードに表示し、ページのタイトルにサイト名を付ける', async () => {
  const metadata = await getBlogPostMetadata(post);
  assert.equal(metadata.openGraph?.title, post.title);
  assert.equal(metadata.openGraph?.siteName, 'NUTMEG');
  assert.equal(metadata.openGraph?.locale, 'ja_JP');
  assert.equal(metadata.title, '技大祭の準備 | NUTMEG');
  assert.equal(metadata.openGraph?.url, `/blogs/${post.id}`);
  assert.equal(metadata.alternates?.canonical, metadata.openGraph?.url);
});

test('説明にアブストをそのまま使い、空ならサイトの説明を使う', async () => {
  const summary = ` ${post.summary} `;
  const metadata = await getBlogPostMetadata({ ...post, summary });
  assert.equal(metadata.description, summary);
  assert.equal(metadata.openGraph?.description, summary);
  const empty = await getBlogPostMetadata({ ...post, summary: '' });
  assert.equal(empty.description, SITE_DESCRIPTION);
  assert.equal(empty.openGraph?.description, SITE_DESCRIPTION);
});

test('記事として公開日とタグを出力し、著者と最終更新日は含めない', async () => {
  const { openGraph } = await getBlogPostMetadata(post);
  assert.ok(openGraph && 'type' in openGraph && openGraph.type === 'article');
  assert.equal(openGraph.publishedTime, post.publishedAt);
  assert.deepEqual(openGraph.tags, post.tags);
  assert.equal('authors' in openGraph, false);
  assert.equal('modifiedTime' in openGraph, false);
});

test('記事画像はファイルのバージョン付きで寸法を指定せず大きなカードに使う', async () => {
  const { openGraph, twitter } = await getBlogPostMetadata(post);
  assert.ok(Array.isArray(openGraph?.images));
  const [image] = openGraph.images;
  assert.equal(typeof image, 'string');
  const url = new URL(String(image), 'https://preview.example.com');
  assert.equal(url.pathname, `/blogs/${post.id}/og-image`);
  assert.ok(url.searchParams.get('v'));
  assert.ok(twitter && 'card' in twitter);
  assert.equal(twitter.card, 'summary_large_image');
  assert.deepEqual(twitter.images, openGraph.images);
});

test('サムネイルがない記事は共通画像を使う', async () => {
  const metadata = await getBlogPostMetadata({ ...post, thumbnail: undefined });
  assert.deepEqual(metadata.openGraph?.images, ['/ogp.png']);
  assert.deepEqual(metadata.twitter?.images, ['/ogp.png']);
});

test('記事を取得できないときはサイト共通のメタデータを返す', async () => {
  const metadata = await getBlogPostMetadata(undefined);
  assert.equal(metadata.title, 'NUTMEG');
  assert.equal(metadata.description, SITE_DESCRIPTION);
  assert.deepEqual(metadata.openGraph, siteOpenGraph);
  assert.equal(metadata.alternates, undefined);
});
