# BooksUp 3.0

BooksUp est une bibliothèque numérique de découverte et d'accès à des œuvres référencées dans des catalogues ouverts.

## Expérience
- Recherche dans Wikisource (français) avec lecteur intégré pour le contenu de la page source sélectionnée.
- Recherche dans Project Gutenberg via Gutendex.
- Affichage des formats réellement fournis par Gutenberg (EPUB, PDF, texte ou HTML lorsqu'ils existent).
- Accès aux formats directement depuis la source d'origine : BooksUp ne copie pas et ne réhéberge pas les fichiers.
- Lecteur dédié avec réglage de taille du texte et mode nuit.
- Interface responsive, sans backend et sans clé API privée.

## Lancer localement
Depuis le dossier du projet, exécuter :

    python -m http.server 8000

Ouvrir ensuite http://localhost:8000.

## Déploiement Render
BooksUp est un site statique.
- Build command : laisser vide (aucune compilation requise).
- Publish directory : .
- Branch : main (ou la branche de validation souhaitée).

## Sources
- Wikisource : https://fr.wikisource.org/
- Gutendex : https://gutendex.com/
- Project Gutenberg : https://www.gutenberg.org/

## Limites importantes
- La lecture intégrée Wikisource affiche le contenu complet de la page/œuvre renvoyée par la source. Certaines œuvres sont organisées en plusieurs pages ou chapitres ; le sommaire et les liens de la source restent nécessaires pour parcourir l'ensemble.
- L'intégration HTML Gutenberg dépend des formats et des règles techniques de la source. Un lecteur externe officiel est toujours proposé comme solution de repli.
- Le filtre Gutendex copyright=false correspond au statut américain ; il ne prouve pas que l'œuvre est dans le domaine public dans tous les pays.
- BooksUp ne fournit pas de conseil juridique. Avant de télécharger, réutiliser ou redistribuer un fichier, vérifiez les conditions officielles et la législation de votre pays.
- Open Library n'est pas encore intégrée à la recherche de cette version. Elle pourra être ajoutée après validation de la stabilité et des règles d'accès.

BooksUp conserve les attributions et liens vers les sources originales.