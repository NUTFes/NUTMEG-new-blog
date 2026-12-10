'use client';

import dynamic from 'next/dynamic';
import { ExtendedRecordMap } from 'notion-types';
import { useEffect, useMemo, useState } from 'react';
import { prepareRecordMapForRendering } from '../../lib/notion-record-map';
import 'react-notion-x/src/styles.css';
import 'prismjs/themes/prism-tomorrow.css';
import 'katex/dist/katex.min.css';

const NotionRenderer = dynamic(
  () => import('react-notion-x').then((mod) => mod.NotionRenderer),
  { ssr: false }
);

// Code（prismjs）と Equation（KaTeX）はブラウザでだけ読み込む。
// prismjs の言語ファイルはグローバルの Prism を前提にしているが、Cloudflare Workers では
// Prism がグローバルに登録されず、サーバー描画で ReferenceError になって 500 を返していた（#63）。
const Code = dynamic(
  () => import('react-notion-x/build/third-party/code').then((mod) => mod.Code),
  { ssr: false, loading: () => <pre className="notion-code">読み込み中…</pre> }
);
// Equation は文中の数式にも使われるので、段落の中に置ける span にする。
const Equation = dynamic(
  () => import('react-notion-x/build/third-party/equation').then((mod) => mod.Equation),
  { ssr: false, loading: () => <span>読み込み中…</span> }
);

interface NotionPageProps {
  recordMap: ExtendedRecordMap;
}

export default function NotionPage({ recordMap }: NotionPageProps) {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const normalizedRecordMap = useMemo(() => prepareRecordMapForRendering(recordMap), [recordMap]);

  useEffect(() => {
    // 初期値をユーザー設定から取得
    const darkMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDarkMode(darkMediaQuery.matches);

    // ユーザーが切り替えた場合のリスナー
    const listener = (e: MediaQueryListEvent) => {
      setIsDarkMode(e.matches);
    };

    darkMediaQuery.addEventListener('change', listener);

    return () => {
      darkMediaQuery.removeEventListener('change', listener);
    };
  }, []);

  return (
    <div className="notion-page">
      <NotionRenderer 
        recordMap={normalizedRecordMap}
        fullPage={false}
        darkMode={isDarkMode} // ユーザー設定に応じて切替
        components={{
          Code: Code,
          Equation: Equation,
        }}
      />
    </div>
  );
}
