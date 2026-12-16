// src/app/layout.tsx

import TopBar from './components/topbar';
import Footer from './components/footer';
import { Noto_Sans_JP } from 'next/font/google';
import { headers } from 'next/headers';
import './globals.css';

const noto = Noto_Sans_JP({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
});

export const runtime = 'edge';

const metadata = {
  title: "NUTMEG",
  description: "長岡技術科学大学、技大祭実行委員会情報局、NUTMEG の公式サイトです。",
  icons: {
    icon: "/favicon.png",
  },
  openGraph: {
    title: "NUTMEG",
    description: "多様な学生が活躍するプロジェクトチーム",
    url: "/",
    siteName: "NUTMEG",
    images: [
      {
        url: "/ogp.png",
        width: 1200,
        height: 630,
      }
    ],
    locale: "ja_JP",
    type: "website",
  },
    keywords: [
    "NUTMEG",
    "長岡技術科学大学",
    "技大祭",
    "学生プロジェクト",
    "学生エンジニア",
    "デザイン",
    "アプリ開発",
    "大学生",
  ],
};

export async function generateMetadata() {
  const requestHeaders = await headers();
  const host = requestHeaders.get('host');
  const protocol = requestHeaders.get('x-forwarded-proto') === 'http' ? 'http' : 'https';
  try {
    return { ...metadata, metadataBase: host ? new URL(`${protocol}://${host}`) : undefined };
  } catch {
    return metadata;
  }
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={noto.className}>
      <body>
        <TopBar />
        <main>{children}</main>
        <div className='hide-on-mobile'>
          <Footer />
        </div>
      </body>
    </html>
  );
}
