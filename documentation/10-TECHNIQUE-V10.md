# Architecture, intégrité et déploiement V10

## Changements

- `services/api-v03/commerce.cjs` : commandes et lignes, ventes, registre de stock, index, rôles et transactions.
- `services/api-v03/contact.cjs` : demandes publiques écrites dans SQLite, lecture et traitement administratifs.
- `services/api-v03/operations.cjs` : CRUD des producteurs/parcelles sans lot et des collectes non réceptionnées.
- `services/api-v03/demo-business.cjs` : jeux liés de profils, produits, collectes, lots finis, conditionnements, ventes et contacts.
- `src/business.tsx`, `src/business.css`, `src/main.tsx`, `src/operations.tsx`, `src/compte08.tsx` : écrans métier, états de chargement, résultat et erreur, navigation.
- SQLite : nouvelles tables `sales_orders`, `sales_order_lines`, `sales_receipts`, `inventory_moves`, `contact_requests`. Les tables et données existantes sont conservées. Les migrations V10 sont additives.

## Règles de cohérence

Les stocks en unités sont le solde des mouvements, et les masses des lots sont suivies séparément en grammes. Le conditionnement d’un lot fini associe le produit, le nombre d’unités et le poids unitaire. La somme des masses conditionnées est plafonnée par la production du lot fini. Le prix de la ligne est fixé côté serveur à la création ou modification du brouillon. Le total de la vente est calculé en ariary à partir des lignes enregistrées. La vente est irréversible dans cette version. Un ajustement de stock doit être motivé et reste historisé.

Les clés étrangères protègent les références et les contraintes uniques empêchent la double vente d’une commande. Les identifiants de demande évitent de dupliquer créations, mouvements et contacts rejoués. La révision de commande empêche la validation d’un brouillon modifié depuis son dernier affichage. Les lignes d’un brouillon supprimé sont retirées, tandis qu’une trace de la commande et de sa clé reste conservée.

Le jeu fictif est chargé uniquement par `--demo`, dans `services/api-v03/data-demo`. Les marqueurs de seed et les écritures sont validés ensemble. Au démarrage normal, aucune donnée de démonstration V10 n’est injectée. La base se crée automatiquement au premier démarrage.

## Sécurité vérifiée

Les API valident types, limites et droits côté serveur, utilisent des paramètres SQL et ne publient pas les demandes de contact. Le tableau de bord opérationnel, le stock et la validation des ventes sont réservés aux administrateurs. Les distributeurs et consommateurs accèdent à leurs commandes. Le taux de soumission du formulaire est limité côté serveur. La recette a vérifié les refus de rôle, l’isolation de commandes, la déconnexion et les tests d’intégrité SQLite. `npm audit` a signalé 0 vulnérabilité connue à la date de recette. Ce résultat ne constitue pas un audit externe. Le serveur HTTP reste lié à 127.0.0.1.

## Rejouer et livrer

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run build:pages
node --test tests/read-json.test.cjs
python tests/non-regression.py ..\Tantsaha-Miombona-V09
python tests/business.py
npm.cmd audit
```

Le navigateur automatisé requiert Node 24, Python et `CHROMIUM_BIN` pointant vers un exécutable Chromium. Lancer `node tests/browser.cjs ../Tantsaha-Miombona-V09` depuis V10. Utiliser les deux BAT fournis pour la recette Windows. Tester aussi un utilisateur, un administrateur, un clic de vente avec quantité insuffisante et l’affichage des rapports sur les équipements réels.

## Déploiement et restauration

1. Extraire la V10 dans un dossier distinct et tester avec `OUVRIR_DEMO_V10.bat`. La démo et l’exploitation utilisent les ports 4305 et 4304 respectivement.
2. Avant bascule de la base réelle, arrêter les écritures puis sauvegarder depuis la V09 par `node services/api-v03/sauvegarder.cjs D:\Sauvegardes\tantsaha-avant-v10.sqlite`. Choisir un fichier absent hors du dépôt. Conserver le dossier V09 et la sauvegarde indépendante.
3. Copier cette sauvegarde dans un dossier de recette vide sous le nom `tantsaha_v03.sqlite`. Pointer `TM_DATA_DIR` vers celui-ci, lancer la V10 et comparer comptes, lots, produits et nouveaux registres. Refaire la copie finale avant ouverture si des écritures sont intervenues.
4. Après validation, publier les sources sur une branche Git et fusionner selon `PUBLICATION-GITHUB.md`. Pages affiche l’aperçu en lecture seule. Le serveur privé et sa base restent locaux.
5. En cas de retour arrière, arrêter les écritures et sauvegarder la V10. Tester la V09 sur une copie séparée. La V09 lit les données historiques sur la copie testée, mais son interface ne gère ni les nouvelles ventes ni le registre de contact. Préserver ces écritures dans la sauvegarde V10 et organiser leur rapprochement avant toute reprise. Restaurer un fichier SQLite cohérent dans un dossier vide, sans mélanger les journaux WAL/SHM.

Les rapports 01 à 08 et leur dossier de captures sont les éléments de référence de la V09. Le rapport joint de recette et les tests V10 constituent la preuve de l’évolution.
