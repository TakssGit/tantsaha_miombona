# Tantsaha Miombona — V11 locale

## Ouvrir sous Windows

1. Extraire tout le ZIP dans un nouveau dossier. Garder votre version précédente à part.
2. Installer Node.js 24 ou supérieur s’il est absent.
3. Double-cliquer sur `OUVRIR_TANTSAHA_V11.bat`. L’adresse est http://127.0.0.1:4304/. Laisser la fenêtre du service ouverte. Le dossier `dist` compilé est fourni et aucune installation npm n’est nécessaire pour l’exploitation.
4. Sur un autre système, depuis le dossier du projet, lancer `node services/api-v03/server.cjs` et ouvrir la même adresse.

## Tester avec les accès prédéfinis

Lancer `OUVRIR_DEMO_V11.bat` sur Windows. Les six profils sont proposés sur la page Connexion en mode démo. Choisir un profil pour remplir le formulaire, puis cliquer sur **Me connecter**. Les identifiants figurent également dans `ACCES-DEMONSTRATION.md`. Le jeu de données et les comptes de démonstration sont isolés sur le port 4305 dans une base distincte.

Les boutons de réseaux sociaux ouvrent les liens renseignés dans **Publication → Coordonnées et identité publique**. Une icône reste inactive tant que son URL HTTP ou HTTPS est absente. Le formulaire de contact de l’application locale enregistre les demandes dans le registre administrateur. GitHub Pages affiche l’aperçu public.

## Premier accès au pilotage

1. Dans le site, créer le compte du responsable avec un mot de passe choisi par lui.
2. Depuis un terminal ouvert dans le dossier du projet, exécuter `node services/api-v03/attribuer-admin.cjs responsable@example.test`, en remplaçant l’adresse d’exemple.
3. Se connecter avec le compte habilité. Le tableau de bord s’ouvre directement et la session reste disponible dans l’onglet après une actualisation.
4. L’espace opérationnel du pilote est réservé aux administrateurs. Les membres disposent de leur espace de demandes. Les consommateurs et distributeurs peuvent aussi gérer leurs commandes en brouillon. Réserver le poste et le dossier de données aux personnes habilitées.

## Procédure de saisie pilote

| Poste | Action dans l’application | Vérification avant enregistrement |
|---|---|---|
| Responsable des producteurs | Producteurs → saisir nom et parcelle | Confirmer l'identité et la parcelle sur la fiche fournisseur |
| Agent de collecte | Collecte → choisir la parcelle, la date et le poids en kg | Reporter la référence TOM sur la fiche et le lot physique |
| Réception et qualité | Réception et qualité → saisir poids reçu, poids accepté, classe et motif | Vérifier la pesée et le contrôle. Le motif est exigé pour tout écart ou une classe C. Un lot rejeté a un poids accepté de zéro |
| Atelier | Transformation → renseigner le produit, la date, chaque poids consommé et le poids fabriqué | Vérifier les pesées et le solde des lots. La validation diminue les quantités de matière première disponibles |
| Magasin | Produits finis → retrouver la référence PF et ses lots sources | Faire correspondre référence PF et étiquette physique |
| Responsable | Tableau de bord → choisir la période et examiner le registre | Réconcilier les poids et les alertes avec les pièces. Imprimer les registres depuis les écrans concernés |

Les poids sont saisis en kg avec trois décimales au plus et conservés en grammes entiers. Le taux A+B est calculé sur les lots reçus. Le taux de rejet est le poids écarté divisé par le poids reçu. Le rendement est le poids de produit fini divisé par le poids de tomates consommées. Pour ce pilote, le formulaire traite une transformation sans ajout de masse. Les recettes avec autres intrants et leur bilan matière restent à modéliser. Les décisions de classe et les seuils sont définis par l’équipe qualité.

## Sauvegarde et reprise

* Sauvegarder avec `node services/api-v03/sauvegarder.cjs sauvegarde-AAAA-MM-JJ.sqlite`. Choisir un nouveau fichier à chaque exécution. Copier le fichier obtenu vers le support de sauvegarde autorisé.
* Pour une restauration, arrêter l’application et conserver une copie du dossier de données actuel. Faire d’abord un essai sur une installation distincte et vide. Placer la sauvegarde comme `services/api-v03/data/tantsaha_v03.sqlite` dans un dossier sans fichiers WAL et SHM associés à une autre base, puis démarrer et comparer comptes, lots et totaux.
* Si une V03 contient des données à reprendre, en faire une sauvegarde SQLite cohérente avant tout transfert. Utiliser une copie de test et contrôler comptes, paramètres et produits après ouverture. Le projet livré initialise sa base au premier démarrage.
* Toute erreur de saisie validée doit être signalée au responsable. La procédure applicative d’annulation ou de correction motivée reste à développer.

## Développement et suite

`npm ci` puis `npm run build` pour recompiler. Pour développer, lancer `npm run api` et `npm run dev` dans deux terminaux.

Avant exploitation définitive, valider avec l’équipe les profils par poste, la grille A/B/C, les unités, les écarts admis et les indicateurs du tableau de bord. Compléter ensuite les prévisions, tournées de transport, actions correctives et clôtures de non-conformités, corrections et inventaires, retours sur ventes, livraisons, paiements, exports et fiches individuelles. Recetter les écrans sur le poste Windows cible et sur téléphone avant tout déploiement partagé.

## Aperçu GitHub Pages

Voir [PUBLICATION-GITHUB.md](PUBLICATION-GITHUB.md) pour le script PowerShell et le déploiement. La compilation Pages locale utilise `npm run build:pages`. La compilation du serveur local utilise `npm run build`.

Pour tester la reprise depuis la V10, exécuter `python tests/non-regression.py ../Tantsaha-Miombona-V10` depuis le dossier V11.

## Dossier d’ingénierie V11

Consulter [la recette V11](documentation/09-VALIDATION-V11.md) et [la documentation technique et de déploiement V11](documentation/10-TECHNIQUE-V11.md). Les rapports 01 à 08 documentent la V09.

Depuis le tableau de bord local, ouvrez **Commandes, stock et ventes** ou **Demandes de contact**. Un brouillon ne réserve pas le stock. À la validation d’une vente, le serveur contrôle les quantités et enregistre le total et les sorties dans la même transaction. Un mouvement de conditionnement peut référencer un lot fini, avec un poids explicite par unité.

### Nouveautés V11

- **Tableau de bord** : synthèse de la période avec indicateurs calculés dans SQLite, évolution de la production transformée et activités récentes.
- **Paramètres** : interface administrateur pour l’identité, les valeurs métier, les comptes, l’affichage et les mentions légales. **Publication** reste disponible pour gérer le catalogue.
- **Rapports et exports** : ouvrez le registre du module, recherchez et filtrez les lignes, puis choisissez **Aperçu avant impression** ou **Exporter CSV**. Pour un PDF, sélectionnez l’option d’enregistrement dans le dialogue du navigateur.
- **Mentions légales** : rédigez puis faites valider le texte avant publication. L’aperçu Pages utilise uniquement la configuration publique exportée et redéployée.

Voir [la note de version et de recette](documentation/11-PILOTAGE-PARAMETRES-RECETTE.md).
