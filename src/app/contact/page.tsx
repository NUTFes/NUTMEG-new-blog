export const runtime = 'edge';
export { generateSiteMetadata as generateMetadata } from '../lib/request-metadata';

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
