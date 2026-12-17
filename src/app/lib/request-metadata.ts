import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { siteOpenGraph } from './site-metadata';
import { resolveSiteUrl } from './site-url';

// 既定の 404 を静的に保つため、リクエストを読む処理は各ページのセグメントで使う。
export async function generateSiteMetadata(): Promise<Metadata> {
  return {
    metadataBase: resolveSiteUrl(await headers()),
    openGraph: siteOpenGraph,
  };
}
