# Audit initial de la V08

Référence analysée : archive V08 livrée, avec sources, builds Node et Pages, tests et lanceurs. L’analyse a couvert l’arborescence, les points d’entrée, les routes et contrôles serveur, le schéma SQLite, les parcours, les styles, les actifs et le déploiement. Les modules historiques non importés sont recensés et conservés.

## État des lieux

| Périmètre | Situation V08 |
|---|---|
| Vitrine | React 18, TypeScript, Vite 5 et React Router 6. Accueil, À propos, catalogue éditorial, recherche et filtres, liens de contact. |
| Commerce | Catalogue dynamique SQLite, gestion des fiches et publication. Le formulaire de contact public présente un exemple. Aucun panier ni paiement dans le périmètre actif. |
| Exploitation | Pilotage des producteurs, lots, réceptions, transformation et produits finis. Quantités en grammes entiers, contrôles de dates et bilan matière à la transformation. |
| Membres | Inscription limitée par le serveur, connexion et demandes privées. Le rôle administrateur est attribué par la commande locale. Six profils existent dans le jeu de démonstration. |
| Données | Node 24 HTTP et SQLite WAL. API en boucle locale. Deux bases indépendantes pour le mode normal et la démonstration. |
| Publication | GitHub Pages sert le build Vite dédié, avec navigation par fragments et indicateurs fictifs en lecture seule. |
| Dépendances | react, react-dom, react-router-dom, lucide-react. Outils de compilation TypeScript, Vite et plugin React. Serveur basé sur Node sans paquet d’exécution npm supplémentaire. |
| Historique | Modules portal, metier, gestion06, dashboard-gestion, suivi07, produits08g et i18n08i présents dans les sources. Les routes actives sont définies par App dans main.tsx. |

## Anomalies et priorités

| ID | Priorité | Constat V08 | Décision V09 |
|---|---|---|---|
| A01 | P0 | Aucun défaut bloquant constaté sur le périmètre local lors de l’inspection et de la régression de référence. | Maintenir la distinction Pages et serveur privé. |
| A02 | P1 | JSON invalide ou nul sur certaines routes renvoie une erreur interne. Le dépassement de taille coupe la connexion sans réponse API exploitable. | Centraliser la lecture, borner les octets et retourner 400 ou 413, y compris dans les modules. |
| A03 | P1 | La réception repose sur une lecture suivie d’une mise à jour sans garde SQL. L’audit des réceptions n’est pas dans la même transaction. | Conditionner la mise à jour et journaliser dans la même transaction. |
| A04 | P2 | Navigation mobile principalement dans le menu replié, hiérarchie catalogue très linéaire. | Ajouter des raccourcis en bas, densifier les cartes et mieux distinguer recherche/filtres. |
| A05 | P2 | Navigation du pilotage, indicateurs et états visuels manquent de hiérarchie. Agrégation répétée des lots par date. | Renforcer la lisibilité et calculer les index en une passe. |
| A06 | P2 | Visuel principal JPEG complet également téléchargé sur petit écran. | Dérivés WebP responsives à partir de l’actif existant. |
| A07 | P2 | Pas de recette écrite consolidant références, sécurité, non-régression et rollback. | Livrer dossier de recette et fournir des commandes reproductibles. |
| A08 | P3 | Styles historiques et styles successifs, modules non routés conservés. | Reporter la consolidation à une intervention dédiée. |
| A10 | P1 | L’audit npm V08 signale 5 paquets, dont 4 de sévérité élevée. | Mettre à niveau React Router et Vite, réauditer puis retester les routes. |
| A09 | P3 | Les sessions onglet utilisent sessionStorage avec un jeton accessible au JavaScript de l’application. | Conserver le contrat local. Étudier des cookies HttpOnly si un service privé distant est demandé. |

## Références visuelles consultées

| Référence | Principe repris |
|---|---|
| [Application mobile](https://fr.pinterest.com/pin/252060910390712912/) | Navigation basse et priorité aux actions usuelles. |
| [Boutique](https://fr.pinterest.com/pin/1088393434980086803/) | Recherche visible, catégories tactiles et cartes illustrées. |
| [Pilotage web](https://fr.pinterest.com/pin/244812929741091658/) | Rail de navigation, indicateurs synthétiques et visualisation comparée. |
| [Page publique](https://fr.pinterest.com/pin/1053420169112505607/) | Bandeau éditorial, surfaces douces et segmentation des familles. |

Les illustrations du produit, les libellés métier et les données de la V08 forment la base de la V09. Les images Pinterest sont des références de conception.
