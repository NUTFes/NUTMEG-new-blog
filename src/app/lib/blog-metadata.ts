import type { Metadata } from 'next';
import type { BlogPost } from '../types/blog';
import { getBlogOgImagePath } from './blog-og-image';
import { SITE_DESCRIPTION, SITE_NAME, siteOpenGraph } from './site-metadata';

export async function getBlogPostMetadata(post: BlogPost | undefined): Promise<Metadata> {
  if (!post) {
    return { title: SITE_NAME, description: SITE_DESCRIPTION, openGraph: siteOpenGraph };
  }

  const url = `/blogs/${post.id}`;
  const description = post.summary?.trim() ? post.summary : SITE_DESCRIPTION;
  const images = [await getBlogOgImagePath(post)];

  return {
    title: `${post.title} | ${SITE_NAME}`,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: post.title,
      description,
      siteName: SITE_NAME,
      locale: siteOpenGraph.locale,
      type: 'article',
      url,
      images,
      publishedTime: post.publishedAt,
      tags: post.tags,
    },
    twitter: { card: 'summary_large_image', title: post.title, description, images },
  };
}
