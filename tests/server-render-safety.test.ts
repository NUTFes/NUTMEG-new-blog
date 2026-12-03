import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import ts from 'typescript';
import { PRODUCTION_SITE_URL, resolveSiteUrl } from '../src/app/lib/site-url';

const root = fileURLToPath(new URL('..', import.meta.url));
const srcDir = join(root, 'src');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(?:ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

function parse(path: string): ts.SourceFile {
  return ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}

function visit(node: ts.Node, fn: (node: ts.Node) => void) {
  fn(node);
  ts.forEachChild(node, (child) => visit(child, fn));
}

// #63: prismjs の言語ファイルはグローバルの Prism を前提にしている。Cloudflare Workers では
// Prism がグローバルに登録されないので、サーバー描画で読み込むと ReferenceError になり、
// 記事とプロジェクトの詳細ページが 500 を返していた。
const BROWSER_ONLY_MODULE = /^(?:react-notion-x\/build\/third-party\/|prismjs\/components\/)/;

test('no source file loads prismjs language files or react-notion-x third-party components statically', () => {
  const found: string[] = [];
  for (const path of sourceFiles(srcDir)) {
    visit(parse(path), (node) => {
      let specifier: string | undefined;
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
        // import x from '…' / import '…' / export … from '…'
        if (node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
          specifier = node.moduleSpecifier.text;
        }
      } else if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === 'require' &&
        node.arguments[0] &&
        ts.isStringLiteralLike(node.arguments[0])
      ) {
        specifier = node.arguments[0].text;
      }
      if (specifier && BROWSER_ONLY_MODULE.test(specifier)) {
        found.push(`${relative(root, path)}: ${specifier}`);
      }
    });
  }
  assert.deepEqual(found, [], 'load these with next/dynamic and { ssr: false } instead');
});

// dynamic(() => import('…'), { ssr: false }) の呼び出しを、読み込むモジュールごとに集める。
function dynamicImports(path: string): Map<string, boolean> {
  const result = new Map<string, boolean>();
  visit(parse(path), (node) => {
    if (!ts.isCallExpression(node) || !ts.isIdentifier(node.expression) || node.expression.text !== 'dynamic') return;
    const [loader, options] = node.arguments;
    if (!loader) return;
    let specifier: string | undefined;
    visit(loader, (inner) => {
      if (
        !specifier &&
        ts.isCallExpression(inner) &&
        inner.expression.kind === ts.SyntaxKind.ImportKeyword &&
        inner.arguments[0] &&
        ts.isStringLiteralLike(inner.arguments[0])
      ) {
        specifier = inner.arguments[0].text;
      }
    });
    if (!specifier) return;
    const ssrFalse =
      !!options &&
      ts.isObjectLiteralExpression(options) &&
      options.properties.some(
        (prop) =>
          ts.isPropertyAssignment(prop) &&
          ts.isIdentifier(prop.name) &&
          prop.name.text === 'ssr' &&
          prop.initializer.kind === ts.SyntaxKind.FalseKeyword
      );
    result.set(specifier, ssrFalse);
  });
  return result;
}

test('NotionPage loads Code and Equation with next/dynamic and { ssr: false }', () => {
  const loaded = dynamicImports(join(srcDir, 'app/components/NotionPage/notionPage.tsx'));
  for (const name of ['code', 'equation']) {
    const specifier = `react-notion-x/build/third-party/${name}`;
    assert.equal(loaded.get(specifier), true, `${specifier} must be loaded with next/dynamic and { ssr: false }`);
  }
});

// #63: metadataBase が無いと、og:image が http://localhost:3000/ogp.png になる。
test('root layout sets metadataBase', () => {
  const source = readFileSync(join(srcDir, 'app/layout.tsx'), 'utf8');
  assert.match(source, /metadataBase:\s*resolveSiteUrl\(process\.env\.NEXT_PUBLIC_SITE_URL\)/);
});

test('resolveSiteUrl uses NEXT_PUBLIC_SITE_URL and falls back to the production URL', () => {
  assert.equal(PRODUCTION_SITE_URL, 'https://blog.nutmeg.cloud');
  assert.equal(resolveSiteUrl(undefined).href, 'https://blog.nutmeg.cloud/');
  assert.equal(resolveSiteUrl('').href, 'https://blog.nutmeg.cloud/');
  assert.equal(resolveSiteUrl('   ').href, 'https://blog.nutmeg.cloud/');
  assert.equal(
    resolveSiteUrl('https://develop.nutmeg-new-blog.pages.dev').href,
    'https://develop.nutmeg-new-blog.pages.dev/'
  );
  assert.equal(resolveSiteUrl(' http://localhost:3000 ').href, 'http://localhost:3000/');
  // 読めない値でページの描画を止めない
  assert.equal(resolveSiteUrl('blog.nutmeg.cloud').href, 'https://blog.nutmeg.cloud/');
  assert.equal(resolveSiteUrl('not a url').href, 'https://blog.nutmeg.cloud/');
  assert.equal(resolveSiteUrl('javascript:alert(1)').href, 'https://blog.nutmeg.cloud/');
  assert.equal(new URL('/ogp.png', resolveSiteUrl(undefined)).href, 'https://blog.nutmeg.cloud/ogp.png');
});
