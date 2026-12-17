// src/app/layout.tsx

import TopBar from './components/topbar';
import Footer from './components/footer';
import { Noto_Sans_JP } from 'next/font/google';
import { SITE_DESCRIPTION, SITE_NAME } from './lib/site-metadata';
import './globals.css';

const noto = Noto_Sans_JP({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
});

export const metadata = {
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  icons: {
    icon: "/favicon.png",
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
