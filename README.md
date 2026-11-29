# Claira Volley : Live Stats

Application web de saisie et de statistiques de matchs de volley-ball, conçue pour être utilisée au bord du terrain, sur téléphone. Elle enregistre chaque action de chaque joueur pendant le match, puis produit des bilans par équipe, par joueur, par match et sur la saison.

Elle fonctionne sans serveur ni compte : tout tourne dans le navigateur et les données restent sur l'appareil.

Application en ligne : [zery66250-spec.github.io/claira-volley](https://zery66250-spec.github.io/claira-volley/)

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Actions suivies](#actions-suivies)
- [Données et sauvegarde](#données-et-sauvegarde)
- [Architecture](#architecture)
- [Lancement](#lancement)
- [Usage de l'IA](#usage-de-lia)
- [Contributeurs](#contributeurs)

## Fonctionnalités

L'interface se compose de cinq écrans, accessibles par la barre de navigation : en bas de l'écran sur téléphone, à portée du pouce, en haut sur tablette et ordinateur.

- **Direct** : création d'un match (adversaire, date), puis saisie des actions. On choisit le set (1 à 5), le joueur, la catégorie, puis le résultat de l'action. Chaque résultat est un bouton qui ajoute une saisie et affiche le total du joueur, du set et de la catégorie en cours. La dernière action peut être annulée. Un match en cours peut être annulé entièrement, après confirmation.
- **Scores** : saisie des points de chaque set. Le score en sets gagnés se calcule seul (25 points, 15 au cinquième set, deux points d'écart). Le match se termine quand l'un des camps a gagné trois sets et que les scores sont cohérents ; un match terminé peut être rouvert pour correction. Le score n'est pas déduit des actions saisies.
- **Stats** : bilan par catégorie, pour un match choisi ou pour l'ensemble des matchs terminés de la saison. Cinq boutons (Service, Réception, Contre, Attaque, Défense) affichent une catégorie à la fois ; le choix est gardé quand on change de match. La catégorie présente une barre de répartition, la ligne de l'équipe, un bloc par joueur ayant agi et, sur une ligne, les joueurs sans action. Le bilan s'imprime ou s'exporte en PDF depuis le navigateur, avec les cinq catégories.
- **Historique** : nombre de matchs, de victoires et de défaites, liste des matchs avec leurs scores, ouverture d'un match, accès à ses statistiques, suppression, et tableau comparant les matchs terminés.
- **Équipe** : gestion de l'effectif (nom, numéro, poste), sauvegarde et restauration des données, export CSV. Une modification de l'effectif s'applique aux nouveaux matchs ; les matchs existants gardent leur effectif.

L'apparence est claire par défaut (neutres chauds, accent ambre). L'interrupteur en haut à droite de l'en-tête passe au thème sombre (accent turquoise) et le choix est gardé. L'impression reste toujours claire.

## Actions suivies

| Catégorie | Résultats possibles |
|---|---|
| Service | Safe, Ace, Raté |
| Réception | Parfaite, Positive, Négative, Ratée |
| Contre | Gagnant, Positif, Raté |
| Attaque | Gagnante, Défendue, Ratée |
| Défense | Parfaite, Réussie, Ratée |

Les pourcentages de l'équipe se calculent sur le total des actions de l'équipe, pas sur la moyenne des joueurs. « n/d » signifie qu'aucune action n'a été saisie dans la catégorie.

## Données et sauvegarde

- Les données sont enregistrées dans le stockage local du navigateur (clé `claira-volley-v1`), sur l'appareil uniquement. Aucune donnée n'est envoyée sur un réseau.
- Si le stockage est indisponible, un bandeau invite à exporter une sauvegarde avant de fermer la page.
- Le choix d'apparence est gardé dans une clé à part (`claira-volley-theme`), hors des sauvegardes. Un court script en ligne du `<head>` de `index.html` lit cette clé avant le premier affichage, pour que le thème sombre ne laisse pas passer une image claire ; c'est le seul script en ligne, les autres sont externes avec `defer`.
- **Sauvegarde JSON** (`claira-sauvegarde.json`) : contient tous les joueurs et tous les matchs. Elle permet de transférer les données vers un autre appareil ; la restauration remplace les données actuelles, après confirmation.
- **Export CSV** (`claira-actions.csv`) : une ligne par action, colonnes Date, Adversaire, Set, Joueur, Numéro, Catégorie, Résultat. Séparateur point-virgule, encodage UTF-8 avec BOM pour une ouverture directe dans un tableur. Un texte qui commence par `=`, `+`, `-` ou `@` (nom d'adversaire ou de joueur) est précédé d'une apostrophe : le tableur l'affiche au lieu de le calculer comme une formule.

## Architecture

La page `index.html` charge des feuilles de style et des scripts classiques du dossier du projet, ainsi que l'icône `favicon.svg`. Il n'y a aucune dépendance, aucune ressource distante et aucune étape de construction.

- `css/` : `tokens.css` (couleurs claires et sombres, tailles, espacements), `base.css` (page, texte, champs), `components.css` (boutons, navigation, cartes, tableaux, dialogue), `views.css` (écran des statistiques), `print.css` (impression).
- `js/` : `config.js` (règles du score, écrans, catégories, effectif par défaut, messages), `theme.js` (apparence claire ou sombre), `util.js` (échappement HTML, identifiants, dates), `icons.js` (icônes), `domain.js` (logique des matchs et des statistiques, sans accès à la page), `storage.js` (stockage local, exports), `backup.js` (lecture et contrôle d'une sauvegarde), `dialogs.js` (confirmations), `router.js` (adresse de la page), `app.js` (état, actions de l'utilisateur, affichage).
- `js/views/` : un fichier par écran (`live`, `scores`, `stats`, `history`, `team`) et la barre de navigation (`nav`). Chaque vue produit le HTML de son écran, redessiné à chaque action.
- L'état complet (effectif, matchs, actions, scores) est un objet unique, enregistré dans le stockage local à chaque modification.
- Chaque match conserve sa propre copie de l'effectif et la liste de ses actions, repérées par joueur, set, catégorie et résultat.
- L'écran affiché, la catégorie de statistiques et le match choisi sont écrits dans l'adresse (par exemple `#stats?category=2&match=<identifiant>`) : Retour, rechargement et lien collé retrouvent le même écran. Seuls des identifiants y figurent, jamais un nom ; un match absent de l'appareil retombe sur la saison.
- Les boutons et champs portent des attributs `data-action` ou `data-change`, lus par deux écouteurs uniques : aucun gestionnaire n'est écrit dans le balisage.

## Lancement

Sans rien installer, ouvrir la page en ligne ci-dessus. Pour l'utiliser en local :

1. Récupérer le dépôt : `git clone https://github.com/zery66250-spec/claira-volley.git`.
2. Ouvrir `index.html` dans un navigateur récent (Chrome, Firefox, Safari, Edge), sur ordinateur ou téléphone.

Pour servir la page sur le réseau local, par exemple pour l'ouvrir depuis un téléphone, lancer `python3 -m http.server 8000` dans le dossier du projet, puis ouvrir `http://<adresse-de-l-ordinateur>:8000` sur l'appareil.

## Usage de l'IA

Claude Code (Anthropic) a servi à restructurer le code en fichiers séparés, concevoir l'interface (écrans, thèmes clair et sombre, accessibilité) et rédiger la documentation. Chaque modification a été relue et validée par un contributeur humain. L'application elle-même ne contient aucun composant d'IA.

## Contributeurs

- Louis Cagnion
- zery66250-spec (compte GitHub, propriétaire du dépôt)
