# BooksUp 3.0

BooksUp 3.0 conserve intégralement l'interface et l'identité visuelle de BooksUp 2.0. Cette version améliore uniquement l'accès aux contenus : lecture intégrée des textes Wikisource, lecture des livres Project Gutenberg lorsque le format HTML est disponible et liens directs vers les fichiers proposés par la source.

## Fonctionnalités
- Interface BooksUp 2.0 conservée.
- Recherche dans Wikisource et Project Gutenberg via leurs catalogues publics.
- Lecteur intégré Wikisource.
- Lecteur intégré Project Gutenberg lorsque la source fournit un format HTML compatible.
- Liens de téléchargement pour les formats effectivement proposés par Project Gutenberg (EPUB, PDF, TXT selon disponibilité).
- Les fichiers sont servis par les bibliothèques d'origine ; BooksUp ne les copie ni ne les réhéberge.
- Aucun compte, backend ou clé API privée nécessaire.

## Lancer localement
Dans le dossier du projet :

    python -m http.server 8000

Puis ouvrir http://localhost:8000.

## Déploiement Render
Site statique :
- Build command : vide.
- Publish directory : .
- Branch : booksup-3-preserve-design (prévisualisation) ou main après validation.

## Sources et limites juridiques
- Wikisource : https://fr.wikisource.org/
- Project Gutenberg : https://www.gutenberg.org/
- Gutendex : https://gutendex.com/

La présence d'un livre dans un catalogue public ne signifie pas automatiquement que son téléchargement ou sa réutilisation est autorisé dans tous les pays. Les liens mènent vers les fichiers servis par les sources ; vérifiez les conditions officielles et la législation applicable à votre pays. Les œuvres Wikisource peuvent être organisées en plusieurs pages ou chapitres : la lecture intégrée affiche la page sélectionnée et conserve les liens de navigation de la source.
