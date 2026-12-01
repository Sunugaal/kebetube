import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'À propos | Kebetube',
  description: 'Les vidéos YouTube et TikTok qui font parler le Sénégal et la diaspora, expliquées.',
};

const VALUE_PROPS = [
  {
    title: 'Les tendances du moment',
    text: 'Ce qui buzze à Dakar et dans la diaspora, réuni en un seul endroit, YouTube et TikTok mélangés.',
    icon: 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6',
  },
  {
    title: 'Le contexte',
    text: 'Les expressions, les références et les histoires derrière chaque tendance, expliquées simplement.',
    icon: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  {
    title: 'Partagé en un geste',
    text: 'Envoie une tendance sur WhatsApp avec un bel aperçu, ou copie ses hashtags pour TikTok et X.',
    icon: 'M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z',
  },
];

export default function AboutPage() {
  return (
    <main className="flex min-h-screen flex-col">
      <section className="relative overflow-hidden bg-red-600 px-4 py-20 text-center text-white">
        <div className="relative z-10 mx-auto max-w-2xl">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-red-600 shadow-lg">
            <svg className="h-8 w-8 fill-current" viewBox="0 0 24 24" aria-hidden>
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          <h1 className="mb-4 text-4xl font-extrabold tracking-tight md:text-6xl">Kebetube</h1>
          <p className="mb-8 text-xl font-medium opacity-90 md:text-2xl">Les tendances du Sénégal, avec le contexte.</p>
          <Link
            href="/"
            className="inline-block w-full rounded-full bg-white px-8 py-3 font-bold text-red-600 shadow-lg transition hover:bg-gray-100 sm:w-auto"
          >
            Voir les tendances
          </Link>
        </div>
      </section>

      <section className="bg-white px-4 py-16">
        <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-3">
          {VALUE_PROPS.map((item) => (
            <div key={item.title} className="rounded-xl bg-gray-50 p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={item.icon} />
                </svg>
              </div>
              <h2 className="mb-2 text-lg font-bold">{item.title}</h2>
              <p className="text-gray-600">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-auto border-t border-gray-800 bg-gray-900 px-4 py-10 text-gray-400">
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-4 md:flex-row">
          <div className="font-bold text-white">Kebetube © 2026</div>
          <div className="flex space-x-6 text-sm">
            <Link href="/" className="hover:text-white">
              Accueil
            </Link>
            <Link href="/terms" className="hover:text-white">
              Conditions
            </Link>
            <Link href="/privacy" className="hover:text-white">
              Confidentialité
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
