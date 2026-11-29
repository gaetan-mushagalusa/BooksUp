# BooksUp 2.0

BooksUp est une bibliothèque numérique statique qui découvre des œuvres à partir de catalogues ouverts. Cette refonte remplace l'ancien catalogue HTML rempli de liens PDF par une recherche connectée à des API publiques.

## Fonctionnalités

- Recherche et pagination dans Wikisource en français.
- Lecteur intégré pour afficher le texte d'une page Wikisource dans BooksUp.
- Suggestions de couvertures et de courts extraits lorsque Wikisource les fournit.
- Recherche dans le catalogue Project Gutenberg via Gutendex, avec langue, popularité et pagination.
- Fiche officielle Project Gutenberg pour consulter les formats et lire le livre.
- Pages Accueil, Bibliothèque et Explorer les thèmes, avec interface responsive.
- Aucune clé API privée, aucun compte développeur et aucun serveur backend requis.

## Sources de données

| Source | Ce que BooksUp affiche | Lecture |
|---|---|---|
| Wikisource (français) | Pages, extraits et miniatures disponibles | Dans le lecteur BooksUp via l'API MediaWiki |
| Gutendex / Project Gutenberg | Titres, auteurs, sujets, langues, couvertures et popularité | Sur la fiche officielle Project Gutenberg |

Voir [SOURCES-ET-DROITS.md](SOURCES-ET-DROITS.md) et la page [Sources et droits](sources-et-droits.html) avant toute publication ou réutilisation de contenu.

## Lancer sur Windows

Le plus simple est d'ouvrir le dossier dans Visual Studio Code et de lancer **Live Server** sur `index.html`.

Sans extension, ouvrez un terminal dans le dossier et exécutez :

```bash
python -m http.server 8000
```

Puis ouvrez `http://localhost:8000` dans votre navigateur.

Il est préférable de passer par un serveur local plutôt que d'ouvrir directement `index.html` avec `file://`, car les navigateurs peuvent bloquer certaines requêtes entre origines.

## Publier sur GitHub Pages

1. Envoyer le contenu de ce dossier à la racine d'un dépôt GitHub public.
2. Dans le dépôt, ouvrir **Settings → Pages**.
3. Choisir **Deploy from a branch**, puis la branche `main` et le dossier `/ (root)`.
4. Enregistrer et attendre que GitHub Pages publie le site.

Le fichier `index.html` est à la racine pour servir de page d'accueil.

## Limites et droits

- Les API publiques peuvent être indisponibles ponctuellement, modifier leurs réponses ou limiter le nombre de requêtes.
- BooksUp ne télécharge ni ne stocke massivement les fichiers des catalogues externes.
- Le filtre `copyright=false` de Gutendex se rapporte au statut de la collection selon le droit américain ; il ne confirme pas le statut dans tous les pays.
- Sur Wikisource, vérifier la licence de la page source. Les textes peuvent être dans le domaine public ou soumis à une licence libre avec des conditions d'attribution et de partage à l'identique.
- Les anciens PDF de l'archive initiale n'ont pas été copiés dans cette version : leur statut de redistribution n'était pas établi.

## Fichiers principaux

- `index.html` : accueil du site.
- `bibliotheque.html` : recherche, catalogue et lecteur.
- `Sommaire.html` : navigation thématique.
- `Accueil.html` : ancienne adresse conservée par redirection.
- `script.js` : intégration des API, recherche, affichage et lecteur.
- `style.css` : interface responsive.
- `assets/` : logo et bannière BooksUp.
