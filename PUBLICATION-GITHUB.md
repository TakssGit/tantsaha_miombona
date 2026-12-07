# Publier Tantsaha Miombona V11

## Tester l’administration locale

1. Extraire le ZIP. Fermer les serveurs des versions précédentes.
2. Ouvrir `OUVRIR_DEMO_V11.bat` avec Node.js 24 ou supérieur.
3. Sur http://127.0.0.1:4305/connexion, choisir **Administrateur**, puis **Me connecter**. Identifiant `admin@tantsaha.test`, mot de passe `Tantsaha-Demo-2026!`.
4. Le tableau de bord s’ouvre directement. L’actualisation conserve la session dans cet onglet. Utiliser **Mon compte → Déconnexion** pour la terminer.

Pour une installation avec vos propres données, lancer le serveur normal sur le port 4304, créer un compte puis l’habiliter depuis PowerShell dans le dossier du projet :

```powershell
node .\services\api-v03\attribuer-admin.cjs responsable@exemple.mg
```

Remplacer l’adresse par celle du compte créé et reconnecter ce compte. Le mot de passe reste celui choisi à l’inscription. Les données V07 de l’installation normale peuvent être reprises à partir d’une sauvegarde SQLite suivant le README.

## Pousser vers GitHub

1. Connectez-vous à GitHub avec les droits de publication pour **TakssGit**. Installez Git pour Windows si nécessaire. Configurez votre identité Git avec `git config --global user.name "Votre nom"` et `git config --global user.email "votre-adresse"` si elle est absente.
2. Créez [un dépôt GitHub](https://github.com/new) public **tantsaha-miombona** sous **TakssGit**. Au premier envoi, laissez le dépôt vide, sans README, licence ni fichier .gitignore.
3. Ouvrez PowerShell dans le dossier **Tantsaha-Miombona-V11** extrait, puis lancez :

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\Publier-GitHub.ps1
```

Git peut ouvrir une fenêtre de connexion GitHub. Pour un autre nom de dépôt, ajoutez `-Depot mon-depot`. Pour une mise à jour ultérieure, relancez depuis le même dossier Git. Si vous repartez d’un ZIP et que le dépôt existe, clonez-le puis appliquez les fichiers du ZIP à la copie clonée avant de lancer le script. Le script refuse d’écraser un historique distant divergent.

## Obtenir le lien à partager

1. Dans **Settings → Pages → Build and deployment**, choisissez **GitHub Actions** comme source.
2. Dans **Actions → Publier l’aperçu GitHub Pages**, choisissez **Run workflow**, branche **main**. Cette exécution manuelle est utile au premier déploiement si le premier push a précédé le réglage Pages.
3. Quand **deploy** est vert, ouvrez le lien de l’environnement **github-pages** ou **Settings → Pages → Visit site**. Vérifiez le lien dans une fenêtre privée avant de le partager.

Lien attendu pour le dépôt proposé : https://takssgit.github.io/tantsaha_miombona/
Lien direct du tableau de bord : https://takssgit.github.io/tantsaha_miombona/#/dashboard

Pages publie la vitrine, le catalogue et les six panneaux du tableau de bord avec des données fictives. Les filtres de période et les registres restent consultables. Les comptes, saisies, publications et données réelles utilisent le serveur Node.js et SQLite. Pour les rendre accessibles à distance, ce serveur doit être hébergé séparément.

## Mettre à jour le dépôt V10 vers V11

Valider d’abord l’archive V11 extraite avec ses deux lanceurs Windows. Pour tester
l’aperçu Pages localement, lancer `npm.cmd ci`, `npm.cmd run build:pages` puis
`node .\node_modules\vite\bin\vite.js preview --outDir dist-pages`. Ouvrir
http://127.0.0.1:4174/ et vérifier l’affichage avec les outils mobiles du navigateur.

Dans votre copie existante du dépôt Git, partir de `main` synchronisée et créer
une branche `feat/v11-pilotage`. Copier les fichiers de la V11 par-dessus ceux du
dépôt, en conservant le dossier `.git` et la configuration Pages. Les lanceurs
V11 portent un nouveau nom. Vérifier la liste avec `git status --short` et
`git diff --stat`, puis pousser la branche et ouvrir une pull request vers
`main`. Garder les bases de données et les secrets en dehors du commit.

- Avec la source **GitHub Actions**, le workflow publie après la fusion vers `main`.
- Avec la source **main /docs**, copier aussi les fichiers de `dist-pages`
  compilés dans `docs`, en conservant `docs/.nojekyll`, et inclure ces fichiers
  au commit de la branche.

Après publication, vérifier la vitrine, le catalogue, le menu et le tableau de
bord sur le lien public déjà utilisé.
