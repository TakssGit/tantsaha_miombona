# Rapport de tests et validation

Environnement de recette : Node 24.22.3, Chromium headless, serveur local et aperçu Pages sous `/tantsaha-miombona/`. Bases de test temporaires et données fictives.

| Famille | Vérification exécutée | Résultat |
|---|---|---|
| Référence | Jeu de non-régression de la V08 avant modification. | Réussi. |
| Compilation | Contrôle TypeScript et builds Vite local et Pages. | Réussi. |
| Unitaire | Lecture JSON, UTF-8 fragmenté, rejet des valeurs invalides, plafond exact et dépassement en octets. | 3/3 tests réussis. |
| Intégration | Calcul de quantité disponible, rejet du dépassement de stock, catalogue publié et paramètres. | Réussi. |
| Sécurité | Contrôles d’origine, d’authentification et de rôle, inscription ADMIN interdite et déconnexion. | Réussi. |
| Concurrence | Deux requêtes simultanées sur le même lot. | Une réponse 201 et une réponse 409. |
| Migration et reprise | Création de données avec V08, lecture dans V09, sauvegarde vérifiée et réouverture en V08. | Réussi. |
| Fonctionnel navigateur | Connexion admin et rechargement, mon espace, fiches produits, paramètres, catalogue dynamique, filtre de catégorie, contact d’aperçu et tableau de bord en lecture seule. | Réussi. |
| Responsive | Accueil, À propos, Catalogue, Tableau de bord et connexion à 320, 375, 430, 620, 768, 1024, 1440 et 1920 px. | Aucun débordement horizontal de page détecté. |
| Navigation | Menu via Échap et retour du focus, raccourcis mobiles, lien actif et chargement de la variante WebP à 375 px. | Réussi. |
| Contenus | Comparaison automatisée du texte principal de la V08 et de la V09 sur les cinq écrans contrôlés. | Identique. |

Les captures du dossier `captures` sont issues de la recette. La validation sur téléphone physique et Windows, puis le contrôle du site après déploiement, restent à effectuer.

## Rejouer

```text
npm ci
npm run build
npm run build:pages
node --test tests/read-json.test.cjs
python tests/non-regression.py ../Tantsaha-Miombona-V08
npm audit --json
```

Pour les vérifications de rendu avec Chromium, renseigner `CHROMIUM_BIN` avec le chemin de l’exécutable et lancer `node tests/browser.cjs ../Tantsaha-Miombona-V08` depuis la racine. Le script utilise Python pour servir le profil Pages et Node pour le profil local. Les ports 4305, 14407 et 49407 doivent être disponibles. `TM_CAPTURE_DIR` permet de conserver les captures.
