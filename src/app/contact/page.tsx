import { headers } from 'next/headers';

export const runtime = 'edge';

export async function generateMetadata() {
  const requestHeaders = await headers();
  const host = requestHeaders.get('host');
  const protocol = requestHeaders.get('x-forwarded-proto') === 'http' ? 'http' : 'https';
  try {
    return {
      metadataBase: host ? new URL(`${protocol}://${host}`) : undefined,
      openGraph: { url: '/', images: ['/ogp.png'] },
    };
  } catch {
    return {};
  }
}

const Contact = () => {
  return (
    <div className="flex flex-col justify-center items-center h-[70vh] text-center">
      <p className="text-lg text-gray-700 dark:text-white">
        このページは現在準備中です。しばらくお待ちください。
      </p>
    </div>
  );
};

export default Contact;
