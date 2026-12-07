# Rapport de performance

Mesures sur les fichiers compilés en environnement local. Les images utilisent le poids réel de leurs fichiers. JS et CSS sont mesurés après compression gzip avec Python. Le total ci-dessous couvre le script, la feuille principale et le visuel du bandeau.

| Ressource Pages | V08 | V09 |
|---|---:|---:|
| JavaScript gzip | 76 955 octets | 84 971 octets |
| CSS gzip | 7 409 octets | 7 396 octets |
| Image principale, profil 375 px à DPR 1 | 247 680 octets | 54 484 octets |
| Image principale, choix WebP 1200 px | 247 680 octets | 149 008 octets |
| Total de ces trois fichiers, profil mobile testé | 332 044 octets | 146 851 octets |

Le surcoût du JavaScript est de 8 016 octets gzip. L’image principale sur le profil mobile testé est environ 78 % plus légère. Le navigateur peut choisir une variante différente selon sa densité. Les actifs historiques sont conservés, ce qui augmente la taille de l’archive.

Les agrégats journaliers et références par lot sont indexés en une passe. Le tri par date et les calculs de masse restent présents. Ce rapport mesure des octets et décrit le changement algorithmique. Il ne contient pas de mesure de LCP en production ni de test de charge réseau.
