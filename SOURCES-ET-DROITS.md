# Sources et droits — BooksUp 2.0

BooksUp est une interface de découverte. Cette version ne copie pas les fichiers des livres externes dans le dépôt.

## Wikisource (lecteur intégré)

- API : `https://fr.wikisource.org/w/api.php`
- Utilisation : recherche de pages et récupération du rendu HTML pour l'afficher dans le lecteur BooksUp.
- Accès : API publique, sans clé API ; les requêtes de navigateur utilisent le paramètre CORS `origin=*`.
- Droits : les textes Wikisource sont publiés sous domaine public ou sous une licence libre compatible, notamment CC BY-SA selon l'œuvre. Le statut exact doit être vérifié sur la page de chaque texte. BooksUp affiche un crédit et un lien vers cette page.
- Le lecteur nettoie le HTML reçu et retire les scripts, formulaires et contenus intégrés non nécessaires avant affichage.

## Project Gutenberg / Gutendex (catalogue externe)

- API catalogue : `https://gutendex.com/books/`
- Collection : catalogue Project Gutenberg, avec recherche, langues, auteurs, sujets, couvertures et pagination.
- Accès : Gutendex est consultable sans clé API.
- Utilisation dans BooksUp : affichage des métadonnées et d'une couverture typographique créée par BooksUp, puis lien vers la fiche officielle `https://www.gutenberg.org/ebooks/ID`.
- BooksUp ne réalise pas de téléchargement en masse, ne copie pas les fichiers Gutenberg dans le dépôt et ne fait pas de liens profonds en masse vers leurs fichiers.
- Project Gutenberg précise que la situation des droits peut varier selon le pays. Le filtre `copyright=false` de Gutendex correspond au statut du catalogue au regard du droit américain et ne vaut pas confirmation juridique pour tous les pays.

## Open Library

Open Library n'est pas branché comme source de résultats dans cette version. Sa documentation précise que ses API publiques ne sont pas prévues pour servir de base de données massive à des services tiers et demande de mettre en cache les recherches, d'identifier l'application et de respecter les limites de requêtes. Les couvertures sont prévues pour être affichées depuis `covers.openlibrary.org`, pas aspirées en masse.

## Principes de BooksUp

1. Toujours conserver un lien vers la fiche source de l'œuvre.
2. Vérifier le statut de licence de chaque œuvre avant toute copie ou redistribution du fichier.
3. Ne pas présenter un accès gratuit à la lecture comme une autorisation universelle de republier le fichier.
4. Ne jamais ajouter à GitHub des fichiers d'origine incertaine ou protégés sans autorisation.

## Références officielles

- [Wikisource — politique de droit d'auteur (français)](https://fr.wikisource.org/wiki/Wikisource:CR)
- [Wikisource — politique de réutilisation](https://en.wikisource.org/wiki/Wikisource:REUSE)
- [Documentation MediaWiki — requêtes CORS](https://www.mediawiki.org/wiki/API:Cross-site_requests)
- [Gutendex — API](https://gutendex.com/)
- [Project Gutenberg — conditions d'utilisation](https://www.gutenberg.org/policy/terms_of_use.html)
- [Project Gutenberg — permissions et licences](https://www.gutenberg.org/policy/permission.html)
- [Open Library — API et règles d'utilisation](https://openlibrary.org/developers/api)
- [Open Library — Covers API](https://openlibrary.org/dev/docs/api/covers)
