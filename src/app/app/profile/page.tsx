import Link from 'next/link';

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-md p-4 text-center">
      <div className="mx-auto mb-4 mt-8 flex h-20 w-20 items-center justify-center rounded-full bg-gray-200" aria-hidden>
        <svg className="h-10 w-10 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 12a5 5 0 100-10 5 5 0 000 10zm0 2c-5.33 0-8 2.67-8 4v2h16v-2c0-1.33-2.67-4-8-4z" />
        </svg>
      </div>
      <h1 className="mb-2 text-xl font-bold">Your profile</h1>
      <p className="mb-6 text-sm text-gray-500">
        Accounts, saved videos and watch history are coming with the beta.
      </p>
      <Link href="/#join" className="inline-block rounded-full bg-red-600 px-6 py-2 text-sm font-bold text-white hover:bg-red-700">
        Join the beta
      </Link>
    </div>
  );
}
