# Architecture et documentation technique

```mermaid
flowchart TD
  U["Navigateur"] --> L["Node 24 local · port 4304"]
  U --> P["GitHub Pages · dist-pages"]
  L --> D["SQLite WAL · exploitation"]
  U --> S["Node 24 démo · port 4305"]
  S --> F["SQLite WAL · données fictives"]
```

## Points d’entrée

- `src/main.tsx` : routes publiques, en-tête, menu mobile et mode Pages.
- `src/responsive-v08.css` et `src/design-v09.css` : couches de présentation et points de rupture. La navigation basse est limitée à 760 px et masquée à l’impression.
- `src/operations.tsx` : indicateurs, agrégats journaliers, formulaires, registres et impressions. Les valeurs quotidiennes et références par lot sont indexées en mémoire au moment du calcul.
- `src/compte08.tsx` : authentification, espace membre et jeton de session dans l’onglet.
- `src/site08k.tsx` et `src/produits08j.tsx` : catalogue dynamique, publication, réglages et gestion des fiches.
- `services/api-v03/server.cjs` : serveur HTTP et routage. `read-json.cjs` borne le corps des requêtes. `operations.cjs` journalise la réception avec la mise à jour SQLite.
- `public/assets/images/v09` : variantes du visuel principal existant. La source JPEG est conservée pour les autres écrans.
- `.github/workflows/pages.yml` : test unitaire du parseur, compilation et publication de `dist-pages`. Le serveur privé est lancé en boucle locale.

## Dépendances et compilation

React et React DOM 18.3.1, TypeScript 5.7.2, Lucide 0.468.0, React Router DOM 7.18.7, Vite 7.3.8 et plugin React 4.7.0. Node 24 fournit le serveur HTTP et SQLite intégrés.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run build:pages
node --test tests/read-json.test.cjs
python tests/non-regression.py ..\Tantsaha-Miombona-V08
```

`dist` utilise les chemins du serveur local. `dist-pages` utilise une base relative et des routes par fragment. Le catalogue éditorial et les écrans de démonstration s’affichent sur Pages. Les formulaires opérationnels et la session authentifiée nécessitent l’API privée.
