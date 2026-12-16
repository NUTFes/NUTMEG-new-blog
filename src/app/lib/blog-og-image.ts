import type { BlogPost } from '../types/blog';
import { getBlogThumbnailPost, type BlogDatabaseSource } from './notion';
import { DEFAULT_OG_IMAGE } from './site-metadata';

type ThumbnailPost = Pick<BlogPost, 'id' | 'thumbnail' | 'thumbnailType'>;
type FetchedImage = { body: ReadableStream<Uint8Array>; contentType: string };

function getThumbnailUrls(post: ThumbnailPost) {
  if (!post.thumbnail) return undefined;
  try {
    const original = new URL(post.thumbnail);
    if (original.protocol !== 'https:' && original.protocol !== 'http:') return undefined;

    const unsigned = new URL(original);
    unsigned.hash = '';
    if (post.thumbnailType === 'file') unsigned.search = '';
    return { original: original.href, unsigned: unsigned.href };
  } catch {
    return undefined;
  }
}

async function getFileId(unsignedUrl: string): Promise<string> {
  const bytes = new TextEncoder().encode(unsignedUrl);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function getBlogOgImagePath(post: ThumbnailPost): Promise<string> {
  const urls = getThumbnailUrls(post);
  if (!urls) return DEFAULT_OG_IMAGE;

  return `/blogs/${post.id}/og-image?v=${await getFileId(urls.unsigned)}`;
}

async function fetchImage(url: string, fetcher: typeof fetch): Promise<FetchedImage | undefined> {
  try {
    const response = await fetcher(url, { cache: 'no-store' });
    const contentType = response.headers.get('content-type');
    if (response.ok && response.body && contentType?.toLowerCase().startsWith('image/')) {
      return { body: response.body, contentType };
    }
    await response.body?.cancel();
  } catch {
    // 取得に失敗したときは呼び出し元で次の画像を選ぶ。
  }
}

function imageResponse(image: FetchedImage, cacheControl: string) {
  return new Response(image.body, {
    headers: {
      'cache-control': cacheControl,
      'content-type': image.contentType,
      'content-security-policy': 'sandbox',
      'x-content-type-options': 'nosniff',
    },
  });
}

export async function serveBlogOgImage(
  post: ThumbnailPost | undefined,
  requestedVersion: string | null,
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  if (!post) return new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } });

  const urls = getThumbnailUrls(post);
  if (urls) {
    const query = new URLSearchParams({ table: 'block', id: post.id, width: '1200', cache: 'v2' });
    const resized = await fetchImage(`https://www.notion.so/image/${encodeURIComponent(urls.unsigned)}?${query}`, fetcher);
    if (resized) {
      const isCurrent = requestedVersion !== null && requestedVersion === await getFileId(urls.unsigned);
      return imageResponse(resized, isCurrent ? 'public, max-age=31536000, immutable' : 'no-store');
    }

    const original = await fetchImage(urls.original, fetcher);
    if (original) return imageResponse(original, 'no-store');
  }

  return defaultImageResponse();
}

function defaultImageResponse(): Response {
  return new Response(null, {
    status: 302,
    headers: { location: DEFAULT_OG_IMAGE, 'cache-control': 'no-store' },
  });
}

export async function serveBlogOgImageForArticle(
  id: string,
  requestedVersion: string | null,
  source?: BlogDatabaseSource,
): Promise<Response> {
  try {
    const post = await getBlogThumbnailPost(id, source);
    return serveBlogOgImage(post, requestedVersion, source?.fetcher);
  } catch (error) {
    console.error('Error fetching blog thumbnail:', error);
    return defaultImageResponse();
  }
}
