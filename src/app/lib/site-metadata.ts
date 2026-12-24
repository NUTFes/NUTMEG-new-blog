import type { Metadata } from 'next';

export const SITE_NAME = 'NUTMEG';
export const SITE_DESCRIPTION = '長岡技術科学大学、技大祭実行委員会情報局、NUTMEG の公式サイトです。';
export const DEFAULT_OG_IMAGE = '/ogp.png';

export const siteOpenGraph = {
  title: SITE_NAME,
  description: '多様な学生が活躍するプロジェクトチーム',
  url: '/',
  siteName: SITE_NAME,
  images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630 }],
  locale: 'ja_JP',
  type: 'website',
} satisfies Metadata['openGraph'];
