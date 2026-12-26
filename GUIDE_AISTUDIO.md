# Installer les modifications dans Google AI Studio

## Avant
Votre version dans AI Studio doit correspondre au dépôt GitHub (commit a89d4d1). Si vous y avez modifié du code sans le pousser, poussez-le d’abord : le ZIP l’écraserait. Gardez une copie (Download ZIP).

## Méthode 1 : envoyer le ZIP
1. Ouvrez votre app, onglet **Code**.
2. Choisissez **Upload zip** et envoyez `pulseclub-aistudio.zip` (projet complet).
3. Vérifiez que `src/lib/clubExchange.ts` existe et que `src/lib/firebase.ts` est inchangé.

Cette option vient d’un conseil d’utilisateur sur le forum Google, pas de la documentation officielle. Si elle n’apparaît pas, prenez la méthode 2.

## Méthode 2 : passer par GitHub (import documenté)
Sur votre ordinateur, dans un clone du dépôt, dézippez l’archive par-dessus, puis :

    git checkout -b roles-clubs
    git add -A
    git commit -m "Cloisonnement des clubs, calendrier, stages"
    git push -u origin roles-clubs

Fusionnez dans `main`, puis dans AI Studio : **+ > Import from GitHub**. AI Studio peut adapter certains fichiers à l’import.

## Consigne à coller après l’import
> Ne réécris aucun fichier. Lance la vérification des types, les tests et le build, puis signale les erreurs sans les corriger.

## Règles Firestore
Publiez le contenu de `firestore.rules` sur la base `ai-studio-multiclubs-6c5e6674-01b7-411f-8eac-23dd9ab7c3ec` après l’avoir testé (console Firebase, simulateur de règles). Elles n’ont pas été testées de mon côté.
