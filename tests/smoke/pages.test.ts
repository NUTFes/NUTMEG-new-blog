// デプロイ済みの環境に HTTP でアクセスして、ページの振る舞いを確かめる。
// #63 の 500 は Cloudflare Workers 上でだけ起きたので、手元の単体テストでは検知できない。
// 実行方法: SMOKE_BASE_URL=https://<確認したい URL> npm run test:smoke
// 確認先で NEXT_PUBLIC_SITE_URL を設定しているときは、同じ値を SMOKE_SITE_URL に指定する。
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from 'cheerio';

const baseUrl = process.env.SMOKE_BASE_URL;
// 未指定でスキップすると「通った」と読み違えるので、失敗させる。
assert.ok(baseUrl, 'set SMOKE_BASE_URL to the deployed site to check');

const OG_IMAGE_URL = new URL('/ogp.png', process.env.SMOKE_SITE_URL || 'https://blog.nutmeg.cloud').href;

async function getPage(path: string) {
  // 転送を追うと、別の環境や別のページを確認して通ってしまうので、追わずに失敗させる。
  const response = await fetch(new URL(path, baseUrl), { redirect: 'manual', signal: AbortSignal.timeout(60_000) });
  assert.equal(response.status, 200, `GET ${path} returned ${response.status}`);
  const $ = load(await response.text());
  // script には Notion の本文データが入るので、画面の文言を調べる対象から外す。
  $('script').remove();
  return {
    text: $('body').text(),
    ogImage: $('meta[property="og:image"]').attr('content'),
    firstLink: (prefix: string) => $(`a[href^="${prefix}"]`).first().attr('href'),
  };
}

// 一覧の先頭を使うので、記事やプロジェクトが入れ替わってもテストを直さなくてよい。
async function getFirstDetailPage(listPath: string) {
  const list = await getPage(listPath);
  // 記事のリンクには表示に使わない長いクエリが付くので、失敗時に読めるようパスだけにする。
  const path = list.firstLink(`${listPath}/`)?.split('?')[0];
  assert.ok(path, `no detail page link found on ${listPath}`);
  return getPage(path);
}

test('top page has the OGP image of the site', async () => {
  const page = await getPage('/');
  assert.equal(page.ogImage, OG_IMAGE_URL);
});

test('an article page is displayed with the OGP image of the site', async () => {
  const page = await getFirstDetailPage('/blogs');
  // 取得に失敗した画面も 200 を返すので、中身も確かめる。
  assert.doesNotMatch(page.text, /記事一覧の取得に失敗しました|記事が見つかりません|記事の読み込みに失敗しました|エラーが発生しました/);
  assert.match(page.text, /公開日:/);
  assert.equal(page.ogImage, OG_IMAGE_URL);
});

test('a project page is displayed with the OGP image of the site', async () => {
  const page = await getFirstDetailPage('/projects');
  assert.doesNotMatch(page.text, /プロジェクトが見つかりません|本文の読み込みに失敗しました/);
  assert.match(page.text, /PM:/);
  assert.equal(page.ogImage, OG_IMAGE_URL);
});

// 指定された URL を取得する API は公開しないので、/api/ogp はクエリの有無によらず 404 になることを確かめる。
const targetUrl = new URL('/contact', baseUrl).href;

for (const path of ['/api/ogp', `/api/ogp?url=${encodeURIComponent(targetUrl)}`]) {
  test(`GET ${path} returns 404`, async () => {
    const response = await fetch(new URL(path, baseUrl), { redirect: 'manual', signal: AbortSignal.timeout(60_000) });
    assert.equal(response.status, 404, `GET ${path} returned ${response.status}`);
  });
}
