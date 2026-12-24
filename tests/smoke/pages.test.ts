// 実行方法: SMOKE_BASE_URL=https://<確認したい URL> npm run test:smoke
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from 'cheerio';

const baseUrl = process.env.SMOKE_BASE_URL;
assert.ok(baseUrl, 'SMOKE_BASE_URL に確認するデプロイ先を指定してください');

const siteOrigin = new URL(baseUrl).origin;
const defaultImage = new URL('/ogp.png', siteOrigin).href;

async function get(path: string | URL) {
  return fetch(new URL(path, siteOrigin), { redirect: 'manual', signal: AbortSignal.timeout(60_000) });
}

async function getPage(path: string) {
  const response = await get(path);
  assert.equal(response.status, 200, `GET ${path} returned ${response.status}`);
  const $ = load(await response.text());
  // 画面に表示される文言を確認するため、Notion の本文データを含む script を除く。
  $('script').remove();
  return $;
}

async function assertImage(response: Response) {
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') ?? '', /^image\//i);
  const size = (await response.arrayBuffer()).byteLength;
  assert.ok(size > 0 && size < 5_000_000, `OGP 画像のサイズは ${size} バイトです`);
}

test('トップページの共通 OGP 画像はアクセス先と同じオリジンにある', async () => {
  const $ = await getPage('/');
  assert.equal($('meta[property="og:image"]').attr('content'), defaultImage);
});

test('ブログ一覧は共通画像を使い、記事のリンクにクエリを付けない', async () => {
  const $ = await getPage('/blogs');
  assert.equal($('title').text(), 'ブログ | NUTMEG');
  assert.equal($('meta[property="og:url"]').attr('content'), new URL('/blogs', siteOrigin).href);
  assert.equal($('meta[property="og:image"]').attr('content'), defaultImage);

  const links = $('a[href^="/blogs/"]').map((_, link) => $(link).attr('href')).get();
  assert.ok(links.length > 0, '記事リンクが見つかりません');
  for (const link of links) assert.match(link, /^\/blogs\/[^/?#]+$/);
});

test('記事の OGP が表示中のタイトルとクエリなしの URL を使い、画像は 5 MB 未満で取得できる', async () => {
  const list = await getPage('/blogs');
  const path = list('a[href^="/blogs/"]').first().attr('href');
  assert.ok(path, '記事リンクが見つかりません');

  // 共有済みのクエリ付き URL でも記事を表示し、メタデータにはクエリなしの URL を使う。
  const articleUrl = new URL(path, siteOrigin);
  const $ = await getPage(`${articleUrl.pathname}?title=old-shared-title`);
  assert.doesNotMatch($('main').text(), /記事一覧の取得に失敗しました|記事が見つかりません|記事の読み込みに失敗しました|エラーが発生しました/);
  assert.match($('main').text(), /公開日:/);
  const title = $('main h2').first().text().trim();
  assert.ok(title, '画面の記事タイトルが見つかりません');
  assert.equal($('meta[property="og:title"]').attr('content'), title);
  assert.equal($('meta[property="og:url"]').attr('content'), articleUrl.href);
  assert.equal($('link[rel="canonical"]').attr('href'), articleUrl.href);

  const imageUrl = $('meta[property="og:image"]').attr('content');
  assert.ok(imageUrl, 'og:image が見つかりません');
  assert.equal(new URL(imageUrl).origin, siteOrigin);
  let image = await get(imageUrl);
  if (image.status === 302) {
    const location = image.headers.get('location');
    assert.ok(location);
    assert.equal(new URL(location, imageUrl).href, defaultImage);
    image = await get(defaultImage);
  }
  await assertImage(image);
});

test('サムネイルのある記事はバージョン付きの画像ルートから直接 200 で配信される', async () => {
  const list = await getPage('/blogs');
  const path = list('a[href^="/blogs/"]').has('img.object-cover').first().attr('href');
  assert.ok(path, '一覧にサムネイルのある記事が見つかりません');

  const article = await getPage(path);
  const imageUrl = article('meta[property="og:image"]').attr('content');
  assert.ok(imageUrl, 'og:image が見つかりません');
  const image = new URL(imageUrl);
  assert.equal(image.origin, siteOrigin);
  assert.equal(image.pathname, `${path}/og-image`);
  assert.ok(image.searchParams.get('v'), '画像のバージョンが見つかりません');
  await assertImage(await get(image));
});

test('プロジェクト詳細が表示され、共通 OGP 画像を使う', async () => {
  const list = await getPage('/projects');
  const path = list('a[href^="/projects/"]').first().attr('href');
  assert.ok(path, 'プロジェクトの詳細リンクが見つかりません');
  const $ = await getPage(path);
  assert.doesNotMatch($('body').text(), /プロジェクトが見つかりません|本文の読み込みに失敗しました/);
  assert.match($('body').text(), /PM:/);
  assert.equal($('meta[property="og:image"]').attr('content'), defaultImage);
});

// 指定された URL を取得する API は公開しないので、/api/ogp はクエリの有無によらず 404 になることを確かめる。
const targetUrl = new URL('/contact', baseUrl).href;

for (const path of ['/api/ogp', `/api/ogp?url=${encodeURIComponent(targetUrl)}`]) {
  test(`GET ${path} returns 404`, async () => {
    const response = await fetch(new URL(path, baseUrl), { redirect: 'manual', signal: AbortSignal.timeout(60_000) });
    assert.equal(response.status, 404, `GET ${path} returned ${response.status}`);
  });
}
