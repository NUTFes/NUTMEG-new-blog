export const PRODUCTION_SITE_URL = 'https://blog.nutmeg.cloud';

// og:image などの相対パスを解決する基準の URL（metadataBase）を決める。
// NEXT_PUBLIC_SITE_URL があればそのオリジンを使い（プレビュー環境など）、無いときや
// http(s) の URL として読めないときは本番の URL にする。ここで例外を投げると
// すべてのページの描画が止まるので、読めない値は本番の URL に戻す。
export function resolveSiteUrl(value: string | undefined): URL {
  const candidate = value?.trim();
  if (candidate) {
    try {
      const url = new URL(candidate);
      if (url.protocol === 'https:' || url.protocol === 'http:') return new URL(url.origin);
    } catch {
      // 読めない値は無視して、本番の URL を使う
    }
  }
  return new URL(PRODUCTION_SITE_URL);
}
