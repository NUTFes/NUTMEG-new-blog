import type { ReactNode } from 'react';

export { generateSiteMetadata as generateMetadata } from '../lib/request-metadata';

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
