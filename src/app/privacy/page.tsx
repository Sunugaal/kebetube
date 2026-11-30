import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <Link href="/" className="mb-8 block font-bold text-red-600">
        ← Retour
      </Link>
      <h1 className="mb-6 text-3xl font-bold">Confidentialité</h1>
      <div className="space-y-4 text-gray-700">
        <p>Dernière mise à jour : novembre 2026.</p>
        <p>Kebetube ne demande aucun compte et ne collecte aucune donnée personnelle à ce stade.</p>
        <p>
          Les vidéos sont intégrées depuis YouTube et TikTok. Leur lecteur n’est chargé que lorsque vous appuyez sur
          lecture ; à partir de là, ces plateformes peuvent déposer leurs propres cookies.
        </p>
        <p>Cette page sera mise à jour avant l’ouverture des envois de vidéos et de la recherche enregistrée.</p>
      </div>
    </main>
  );
}
