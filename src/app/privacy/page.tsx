import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <Link href="/" className="mb-8 block font-bold text-red-600">
        ← Retour
      </Link>
      <h1 className="mb-6 text-3xl font-bold">Confidentialité</h1>
      <div className="space-y-4 text-gray-700">
        <p>Dernière mise à jour : décembre 2026.</p>
        <p>Kebetube ne demande aucun compte utilisateur.</p>
        <p>
          Pour limiter le spam lors des propositions de vidéos, éviter les doubles réactions et gérer les signalements,
          Kebetube utilise un identifiant technique anonyme haché côté serveur (cookie aléatoire <code>kt_did</code>).
          Aucune adresse IP n’est stockée en clair.
        </p>
        <p>
          Le formulaire de proposition peut afficher une vérification anti-robot de Cloudflare (Turnstile). Dans ce cas,
          Cloudflare reçoit les données techniques de votre navigateur, dont son adresse IP, sur cette page uniquement.
        </p>
        <p>
          Les recherches saisies dans la barre de recherche sont journalisées de façon anonyme afin d’identifier les
          sujets manquants au catalogue.
        </p>
        <p>
          La fréquentation du site est mesurée via une instance Umami auto-hébergée, sans cookies publicitaires et sans
          collecte de données personnelles.
        </p>
        <p>
          Les vidéos sont intégrées depuis YouTube et TikTok. Leur lecteur n’est chargé que lorsque vous appuyez sur
          lecture ; à partir de là, ces plateformes peuvent déposer leurs propres cookies.
        </p>
      </div>
    </main>
  );
}
