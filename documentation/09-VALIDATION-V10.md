# Fiche de validation V10

La base fonctionnelle de référence est le ZIP V09. Les trois tests de lecture JSON et la suite de régression V09 ont réussi avant la modification. Aucun fichier SQLite utilisateur n’a été utilisé. Les essais ont utilisé des bases isolées, créées par les tests. Les rapports précédents documentent la V09.

## Inventaire et résultats

| Module et commandes UI | Écritures et garde-fous | Validation V10 |
|---|---|---|
| Connexion démo, tableau de bord, rechargement, déconnexion | Identité côté serveur, session vérifiée, révocation lors de la déconnexion. Les six profils sont fournis uniquement en mode démo. | **VALIDÉ**. API sur les six profils et navigateur sur l’accès admin. |
| Producteurs et parcelles · Enregistrer, Modifier, Supprimer | CRUD sur le couple producteur/parcelle. Les parcelles liées à un lot sont protégées. Journal des modifications. | **VALIDÉ API**. Création, modification, dépendance et suppression. Le formulaire est compilé et accessible dans le pilotage. |
| Collecte · Enregistrer, Modifier, Supprimer | CRUD avant réception, poids en grammes entiers, lot reçu verrouillé. Journal des modifications. | **VALIDÉ API**. Lecture après modification et suppression avant réception. |
| Réception, Transformation, Produits finis · Enregistrer, Ouvrir les réceptions, Voir les registres, Filtrer, Imprimer | Réception unique. Une transformation consomme des lots sous transaction. La lecture des produits finis est dérivée du registre. | **VALIDÉ** pour les écritures API et la navigation testée. L’impression physique reste à recetter. |
| Fiches catalogue et Publication · Créer, Modifier, Supprimer, Publier/Retirer | CRUD du référentiel produit. La suppression d’un produit lié est refusée. La publication règle la visibilité des produits pour les acheteurs. | **VALIDÉ API** pour création, lecture, retrait par suppression hors lien, contrôle des liens et publication. Les écrans existants sont ouverts dans la recette navigateur. |
| Commandes · Nouvelle, Ajouter/Retirer une ligne, Enregistrer, Modifier, Annuler, Supprimer | Création et lecture par propriétaire, modification et suppression logique des brouillons, confirmation des actions sensibles et contrôle de révision. | **VALIDÉ** pour le cycle API et création/relecture dans le navigateur. |
| Ventes · Enregistrer la vente | Une vente par commande. Les lignes, le total, les mouvements et l’audit sont liés. Les brouillons ne réservent pas le stock. | **VALIDÉ** par les tests de prix, double envoi et concurrence API, et vente enregistrée depuis le navigateur. |
| Stock · Mouvement de stock, Enregistrer, consulter le registre | Quantités signées, motif obligatoire, stock non négatif. Conditionnement plafonné par la masse disponible de son lot fini. | **VALIDÉ API**. Entrée, rejouabilité, dépassement refusé et registre réconcilié. |
| Contact public · Enregistrer la demande, registre privé · Marquer comme traitée / Rouvrir | Création et suivi du statut, lecture réservée à l’administration. Le formulaire stocke des demandes dans SQLite. Aucune expédition de courriel. | **VALIDÉ** par soumission navigateur, présence dans le registre et traitement API. |
| Sauvegarde et restauration | Sauvegarde SQLite et contrôles d’intégrité. Conserve ventes, stock, brouillons et demandes. | **VALIDÉ**. Sauvegarde contrôlée et restaurée dans une copie indépendante. |
| GitHub Pages, menu, catalogue et filtres | Lecture seule et données de présentation. Arrivée publique sur Connexion membre avec accès au tableau de bord de démonstration. | **VALIDÉ** dans un aperçu statique local sous le chemin de projet. Publication distante à effectuer. |

## Tests de non-régression

- Builds TypeScript et Vite local et Pages réussis. Suite unitaire JSON : 3 tests passés.
- `tests/non-regression.py` : lecture d’une base V09 sous V10, pilotage, catalogue et publication existants, six profils, permissions, concurrence de réception, restauration V09 sur copie.
- `tests/business.py` : montants exacts, commandes multi-produits, mutations autorisées, conflits en concurrence, rejet du dépassement de stock et de masse, non-duplication, persistance au redémarrage, intégrité et clés étrangères.
- `tests/browser.cjs` : huit largeurs de 320 à 1 920 px, routes publiques, comparaison de contenu V09/V10 hors changements intentionnels, menu et focus, connexion et rechargement, parcours commerce et contact. Vérification des exceptions non interceptées et des réponses 5xx sur les parcours automatisés.

## Fonctions et validations restantes

**NON VALIDÉ pour exploitation complète.** Le périmètre vérifié ne couvre pas un modèle distinct exploitation/producteur/parcelle, la planification des productions et récoltes, l’administration d’utilisateurs et de leurs rôles depuis le web, les retours de ventes, les paiements, les livraisons et la correction des réceptions et transformations déjà validées. Certains éléments historiques non routés de la V09 restent hors périmètre de recette. Chaque contrôle visuel et chaque action de l’ancien module n’a pas été testé individuellement. Validation manuelle sur Windows, téléphone physique, impression et déploiement réel à effectuer.
