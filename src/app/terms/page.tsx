import Link from 'next/link';

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <Link href="/" className="mb-8 block font-bold text-red-600">
        ← Retour
      </Link>
      <h1 className="mb-6 text-3xl font-bold">Conditions d’utilisation</h1>
      <div className="space-y-4 text-gray-700">
        <p>Dernière mise à jour : novembre 2026.</p>
        <p>
          Kebetube présente des vidéos publiques hébergées par YouTube et TikTok, via leurs lecteurs officiels. Les
          vidéos restent la propriété de leurs auteurs ; Kebetube n’en héberge aucune copie.
        </p>
        <p>Un auteur qui souhaite le retrait d’une vidéo peut nous écrire : elle sera retirée sans délai.</p>
      </div>
    </main>
  );
}
