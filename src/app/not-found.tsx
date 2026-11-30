import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <p className="mb-2 text-sm font-bold uppercase tracking-wider text-red-600">404</p>
      <h1 className="mb-4 text-2xl font-bold">This page doesn&apos;t exist</h1>
      <Link href="/app" className="rounded-full bg-red-600 px-6 py-2 text-sm font-bold text-white hover:bg-red-700">
        Back to the feed
      </Link>
    </main>
  );
}
