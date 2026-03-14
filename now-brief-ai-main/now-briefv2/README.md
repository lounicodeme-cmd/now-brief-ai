# Now Brief IA (demo locale)

Dashboard quotidien type « Now Brief » avec :

- **Brief du jour** : zone de texte éditable pour écrire votre résumé.
- **IA qui lit le brief** : un bouton utilise la synthèse vocale du navigateur pour lire le texte du brief et l’agenda.
- **Heure & date** : affichage en temps réel dans le header et dans une carte « Maintenant ».
- **Météo** : récupération de la météo actuelle via l’API publique [Open-Meteo](https://open-meteo.com/), basée sur votre géolocalisation (si vous l’autorisez).
- **Agenda** : ajout d’éléments (heure + texte), stockés dans `localStorage` (uniquement sur votre navigateur).
- **Marchés financiers** : tableau d’indices/actifs avec données d’exemple côté client (pas d’appel à une vraie API de marché).

## Lancer le projet

1. Ouvrez le dossier du projet dans votre explorateur de fichiers.
2. Double-cliquez sur `index.html` pour l’ouvrir dans votre navigateur (Chrome, Edge, etc.).
3. Autorisez la géolocalisation si le navigateur vous le demande pour voir la météo réelle.

> Tout fonctionne en **frontend pur** (HTML/CSS/JS), aucune donnée n’est envoyée à un serveur.

## Personnalisation rapide

- **Brief du jour** : modifiez directement le texte dans la grande zone à gauche.
- **Agenda** : ajoutez/supprimez des évènements, ils restent sauvegardés dans ce navigateur.
- **Voix / vitesse de lecture** :
  - La fonction de lecture se trouve dans `script.js` (`speakBrief()`).
  - Vous pouvez ajuster `utterance.rate` (vitesse) et `utterance.pitch` (intonation).

## Remplacer les marchés d’exemple par une vraie API

Les données des marchés viennent de la fonction `getDemoMarkets()` dans `script.js`. Pour les brancher sur une API réelle :

1. Remplacez `getDemoMarkets()` par un appel `fetch()` vers votre API (avec votre clé si nécessaire).
2. Convertissez la réponse en un tableau d’objets `{ name, last, change }`.
3. Laissez `renderMarkets()` tel quel ou adaptez-le légèrement si votre schéma est différent.

