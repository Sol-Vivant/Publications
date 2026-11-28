// sw.js — désinstallation de l'ancienne Liseuse.
//
// Ce fichier est posé à l'adresse qu'occupait le service worker de la Liseuse
// quand elle était publiée sur sol-vivant.github.io/Publications/liseuse/.
// Il ne fait RIEN d'autre que de retirer ce worker des navigateurs des
// visiteurs qui l'avaient reçu : il efface les copies de pages rangées par
// l'ancienne Liseuse, il se désenregistre, puis il recharge les onglets
// ouverts, qui tombent alors sur la page de déménagement (la 404.html du
// dépôt) et sont renvoyés vers https://lesolvivant.fr/.
//
// Il ne porte AUCUN gestionnaire « fetch » : il n'intercepte rien.
//
// À LAISSER EN PLACE. Tout appareil qui revient après des mois est nettoyé à
// sa première visite en ligne. Le retirer remettrait ces visiteurs dans leur
// état d'origine : l'ancienne Liseuse, servie par l'ancien worker, que rien
// d'autre ne peut retirer.
//
// Tous les caches de l'origine sont effacés : sol-vivant.github.io n'a jamais
// hébergé que la Liseuse (un seul site Pages sur le compte, mesuré le
// 2026-11-28). Ceux de l'ancienne Liseuse portent des noms divers selon les
// époques (workbox-precache…, sv-bundle, sv-data…), tous tombent ainsi.
//
// L'ORDRE DES PAS A ÉTÉ ÉPROUVÉ DANS CHROME (2026-11-28, tmp/ de la session) :
// recharger les onglets AVANT le désenregistrement ne part pas ; les recharger
// APRÈS part en trois secondes. Chaque pas est protégé : si l'un échoue, les
// suivants se font quand même.

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const tenter = async (faire) => {
      try {
        return await faire();
      } catch (e) {
        return undefined; // le pas a échoué : les suivants restent à faire
      }
    };

    // 1. les onglets déjà ouverts passent sous ce worker
    await tenter(() => self.clients.claim());

    // 2. les copies de pages et de données rangées par l'ancienne Liseuse
    await tenter(async () => {
      const noms = await caches.keys();
      await Promise.all(noms.map((nom) => caches.delete(nom)));
    });

    // 3. les onglets ouverts, relevés avant qu'ils ne repartent
    const onglets = (await tenter(() => self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    }))) || [];

    // 4. le désenregistrement : plus rien ne répond avant le réseau ici
    await tenter(() => self.registration.unregister());

    // 5. chaque onglet repart par le réseau
    for (const onglet of onglets) {
      await tenter(() => onglet.navigate(onglet.url));
    }
  })());
});
