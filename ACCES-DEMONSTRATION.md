# Accès prédéfinis V11

Sous Windows, lancer `OUVRIR_DEMO_V11.bat`. Sur un autre système, lancer `node services/api-v03/server.cjs --demo`.
Ouvrir http://127.0.0.1:4305/connexion. Après connexion, le profil Administrateur ouvre directement le tableau de bord. Les autres profils ouvrent Mon espace membre.

Mot de passe commun aux six comptes de démonstration : `Tantsaha-Demo-2026!`

| Profil | E-mail | Accès disponible |
|---|---|---|
| Administrateur | admin@tantsaha.test | Tableau de bord, producteurs, lots, réceptions, qualité, transformation, produits finis, fiches catalogue, publication, stock, ventes et demandes de contact |
| Producteur | producteur@tantsaha.test | Catalogue public, profil et demandes personnelles |
| Point focal | point-focal@tantsaha.test | Catalogue public, profil et demandes personnelles |
| Transformateur | transformateur@tantsaha.test | Catalogue public, profil et demandes personnelles |
| Distributeur | distributeur@tantsaha.test | Catalogue public, profil, demandes et commandes personnelles |
| Consommateur | consommateur@tantsaha.test | Catalogue public, profil, demandes et commandes personnelles |

Le premier démarrage en mode démo ajoute cinq lots réceptionnés, quatre fabrications, trois produits commerciaux, des mouvements, une vente, un brouillon et une demande de contact. La base de démonstration est créée dans `services/api-v03/data-demo`. Le lanceur normal utilise le port 4304 et les comptes propres à l’installation. Les écrans métiers dédiés aux profils et leurs permissions par poste relèvent d’une évolution distincte.
