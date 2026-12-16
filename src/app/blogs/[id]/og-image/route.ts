import type { NextRequest } from 'next/server';
import { serveBlogOgImage } from '../../../lib/blog-og-image';
import { getBlogPosts } from '../../../lib/notion';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const posts = await getBlogPosts();
  return serveBlogOgImage(posts.find((post) => post.id === id), request.nextUrl.searchParams.get('v'));
}
