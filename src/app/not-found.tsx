export const runtime = 'edge';

export default function NotFound() {
  return (
    <div className="flex h-[70vh] items-center justify-center gap-4">
      <h1 className="border-r border-current pr-4 text-2xl font-medium">404</h1>
      <p>This page could not be found.</p>
    </div>
  );
}
