# V11 · Tableau de bord, paramètres et registres

## Changements et fichiers

| Périmètre | Fichiers principaux |
|---|---|
| Synthèse SQLite, préférences, comptes, mentions légales | `services/api-v03/workspace-settings.cjs`, `server.cjs`, `public-config.cjs` |
| Historique technique | `services/api-v03/sauvegarder.cjs` et tables additives |
| Réglages, identité, navigation et page légale | `src/workspace.tsx`, `workspace-context.tsx`, `workspace.css`, `main.tsx` |
| Pilotage et registres | `src/dashboard-summary.tsx`, `operations.tsx`, `business.tsx`, `produits08j.tsx`, `reports.tsx` |
| Identité visuelle | `index.html`, `public/assets/images/tomato-*`, `public/workspace-public.json`, `public/assets/brands/` |
| Recette et livraison | `tests/workspace.py`, `tests/browser.cjs`, fichiers de version et lanceurs V11 |

L’archive V10 a servi de référence de code et la suite V10 a été rejouée avant les modifications. Les migrations sont additives. Aucune base d’exploitation n’a été utilisée.

## Utilisation

1. Lancer `OUVRIR_DEMO_V11.bat`, choisir **Administrateur**, puis ouvrir **Tableau de bord**. Le filtre date s’applique aux collectes, fabrications, ventes et activités. Le nombre de producteurs et de parcelles reflète l’ensemble des enregistrements.
2. Dans **Paramètres**, choisir la catégorie. Les modifications de rôle, les suspensions et les réactivations révoquent les sessions du compte visé. La durée configurée s’applique aux nouvelles sessions. La suspension conserve l’historique.
3. Dans **Mentions légales**, saisir les 13 rubriques du brouillon. Après validation par l’éditeur, sélectionner **Publier le texte validé**. Le public lit la version publiée. Les modifications du brouillon ne changent pas cette version. La date se met à jour à la publication.
4. Dans les registres de gestion, **Aperçu** ouvre une fiche individuelle, **Aperçu avant impression** utilise la liste filtrée et **Exporter CSV** utilise les mêmes résultats. Pour un PDF, choisir **Enregistrer en PDF** dans le dialogue d’impression. Les tableaux sont en A4, avec orientation paysage pour les plus larges. La numérotation des pages dépend de la prise en charge par le navigateur.
5. Pour publier les coordonnées, réseaux et mentions légales approuvés sur Pages, utiliser **Exporter la configuration publique pour Pages** dans **Paramètres → Général**. Vérifier le fichier, remplacer `public/workspace-public.json`, reconstruire puis redéployer. La base locale et les comptes ne sont pas transférés.

Les logos sociaux proviennent de [Bootstrap Icons](https://icons.getbootstrap.com/), sous licence MIT incluse à côté des SVG. Les liens valides configurés sont affichés avec un nom accessible et ouverts dans un nouvel onglet.

## Validation exécutée

| Test | Résultat |
|---|---|
| Tests unitaires JSON et compilation TypeScript/Vite locale et Pages | Réussis |
| Non-régression V10 avec base de recette temporaire, six profils et restauration | Réussie |
| Commandes, stock, ventes concurrentes, contact et intégrité des clés étrangères | Réussis |
| Indicateurs SQLite et période vide, paramètres après redémarrage, refus d’accès, suspension et durée des sessions | Réussis |
| Création, unicité, modification et archivage des référentiels ; brouillon privé, publication et retrait ; historique de sauvegarde | Réussis |
| Chromium de 320 à 1 920 px, parcours de commande et vente, contact, paramètres, mentions légales, génération PDF et export CSV | Réussis sur les parcours automatisés |

## Limites de cette version

- Le modèle V10 enregistre des couples producteur/parcelle, des collectes et des fabrications. Les exploitations distinctes, superficies, cultures et récoltes indépendantes ne sont pas modélisées. Aucun chiffre de remplacement n’est utilisé sur le tableau de bord.
- Les listes métier sont administrables et archivables. Les flux historiques gardent leurs unités, classes et statuts codifiés. La liaison avec chaque formulaire métier reste à développer.
- Les rôles prédéfinis restent la source des permissions. L’affectation, la suspension et la politique de session sont éditables. Les politiques personnalisées par permission et la création d’un compte par l’administrateur restent hors périmètre.
- L’interface reste en français. Les préférences régionales s’appliquent aux nouveaux indicateurs et rapports. Le thème concerne les nouveaux écrans administratifs et le pilotage. Les notifications configurables concernent les alertes intégrées, sans canal externe.
- Les rapports complètent les écrans opérationnels. Les transactions historiques restent verrouillées. Certains registres sont limités à la fenêtre historique de leur API, notamment les mouvements récents et la liste des demandes.
- Les sauvegardes restent réalisées sur l’hôte et vérifiées par l’outil SQLite. L’interface affiche les derniers événements enregistrés par l’outil V11. La restauration demeure une opération locale, hors navigateur. Le journal d’erreurs contient des références et dates, sans requête ni données privées.
- Aucun texte institutionnel n’est fourni comme juridiquement validé. Le poste Windows, l’impression physique et le déploiement GitHub restent à recetter.

## Non-régression et restauration

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run build:pages
node --test tests/read-json.test.cjs
python tests/non-regression.py ..\Tantsaha-Miombona-V10
python tests/business.py
python tests/workspace.py
node tests/browser.cjs ..\Tantsaha-Miombona-V10
```

Le test navigateur utilise Python et `CHROMIUM_BIN`. Avant la bascule, conserver une copie du dossier V10 et une sauvegarde cohérente de la base. Valider la V11 sur une copie séparée. En cas de retour arrière, sauvegarder d’abord les écritures V11 et restaurer la copie V10 dans un dossier vide. Les suspensions et les règles de session V11 ne sont pas appliquées par une exécution V10. Voir les procédures détaillées dans les rapports précédents et `PUBLICATION-GITHUB.md`.
