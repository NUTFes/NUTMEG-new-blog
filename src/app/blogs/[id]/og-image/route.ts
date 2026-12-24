import type { NextRequest } from 'next/server';
import { serveBlogOgImageForArticle } from '../../../lib/blog-og-image';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return serveBlogOgImageForArticle(id, request.nextUrl.searchParams.get('v'));
}
