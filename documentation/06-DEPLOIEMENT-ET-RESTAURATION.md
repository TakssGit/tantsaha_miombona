# Déploiement et restauration

## Préparation locale et progression

1. Extraire V09 à côté de V08 et valider d’abord la démo sous Windows et en affichage mobile.
2. Sauvegarder la base d’exploitation depuis le dossier V08. La commande produit un nouveau fichier et contrôle son intégrité SQLite.
3. Restaurer la sauvegarde dans un répertoire d’essai séparé et lancer V09 avec `TM_DATA_DIR` orienté vers cette copie. Comparer comptes, quantités, fiches et paramètres.
4. Après validation, définir une fenêtre de bascule. Arrêter les écritures sur V08, refaire une sauvegarde finale et vérifier la reprise exacte. Éviter d’utiliser simultanément deux copies comme bases d’exploitation actives.

```powershell
# Dans le dossier V08. Choisir un chemin de sauvegarde neuf, hors dépôt.
node .\services\api-v03\sauvegarder.cjs 'D:\Sauvegardes\tantsaha-avant-v09.sqlite'

# Puis dans le dossier V09. Utiliser un nouveau répertoire de données.
$env:TM_DATA_DIR = 'D:\Tantsaha\recette-v09'
New-Item -ItemType Directory -Path $env:TM_DATA_DIR -ErrorAction Stop
Copy-Item -LiteralPath 'D:\Sauvegardes\tantsaha-avant-v09.sqlite' -Destination (Join-Path $env:TM_DATA_DIR 'tantsaha_v03.sqlite')
node .\services\api-v03\server.cjs
```

Si la base V08 est déjà dans un répertoire personnalisé, conserver la valeur correspondante de `TM_DATA_DIR` au moment de la sauvegarde. Dans des sessions PowerShell distinctes, configurer cette variable pour chaque lancement.

## Publication GitHub Pages

Suivre `PUBLICATION-GITHUB.md`. Après recette locale, pousser `ux/v09-design`, ouvrir une pull request et fusionner vers `main` après validation. GitHub Actions compile et publie depuis ce commit. Si la source existante est `main /docs`, mettre à jour `docs` avec le build Pages et son fichier `.nojekyll`.

## Retour arrière

- Pages : annuler le commit de publication via une pull request de réversion, puis confirmer le déploiement.
- Exploitation : arrêter V09, faire une sauvegarde cohérente de l’état V09, restaurer une copie dans un répertoire vide et la valider avec V08. Ce chemin conserve les nouvelles écritures lorsque la copie est compatible. Le test V09 → V08 a validé une base représentative sans migration de schéma.
- Si seule la sauvegarde d’avant bascule peut être ouverte, garder aussi la base V09 et récupérer les écritures postérieures avant reprise. Ne pas écraser la base active ni copier des fichiers WAL entre deux répertoires.
