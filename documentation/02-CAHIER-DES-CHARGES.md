# Cahier des charges fonctionnel V09

| Exigence | Critère de réception |
|---|---|
| Vitrine responsive | Accueil, À propos et contact consultables sans défilement horizontal de la page dès 320 px. |
| Navigation mobile | Accès rapide à Accueil, Catalogue, À propos et Tableau de bord. L’onglet actif reste identifiable. Les liens de connexion et de contact demeurent dans le menu. |
| Boutique | Conserver les produits, catégories, prix et demandes existants. Recherche et filtres utilisables au toucher et au clavier. |
| Pilotage | Six panneaux, filtres, registres et impression préservés. Le statut lecture seule est visible sur Pages. |
| Données | Réutiliser le schéma SQLite V08 sans migration destructive. Tester la réouverture de la base, une sauvegarde et la restauration. |
| Accès | Distinguer visiteurs, membres et administrateurs. Vérification serveur des rôles sur les routes privées. |
| Qualité des requêtes | Retourner 400 pour un objet JSON invalide et 413 pour un corps au-delà de 20 000 octets. Une réception répétée retourne 409. |
| Déploiement | Livrer les sources et deux compilations testables. Publier après validation sur une branche dédiée. |

Les fonctions réservées au pilote local restent locales. Les transactions commerciales, paiements, envoi effectif du formulaire de vitrine, et droits nouveaux par type de membre sont hors périmètre V09.
