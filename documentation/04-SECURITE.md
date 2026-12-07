# Rapport de sécurité

| Contrôle | Résultat |
|---|---|
| Audit npm de départ | 5 paquets signalés, dont 4 de sévérité élevée et 1 modérée. |
| Audit npm après mise à niveau | 0 vulnérabilité connue signalée par npm au moment de l’audit. |
| Validation de requêtes | Corps JSON invalide ou non objet : 400. Dépassement du plafond : 413 sur l’authentification, les opérations, les produits et les paramètres testés. |
| Accès privé | Contrôle de rôle côté serveur. Inscription ADMIN refusée. API privée inaccessible sans session, et pilotage refusé aux rôles membres testés. |
| Session | Révocation vérifiée après déconnexion. Jeton haché en base, durée serveur de huit heures. |
| Origine | Origine externe refusée dans le test HTTP. API limitée à 127.0.0.1. |
| Données | Bases réelles et bases de démo exclues de l’archive et du dépôt. Les identifiants de démonstration sont destinés uniquement au mode démo isolé. |
| Intégrité | Une réception est enregistrée avec sa trace dans une transaction. Le double envoi donne un succès et un conflit. |

Références : [advisories React Router](https://github.com/advisories/GHSA-x8j4-g9rr-8j87), [correction de redirection](https://github.com/advisories/GHSA-7m2v-44vx-v55w). L’audit de dépendances couvre les avis connus à sa date. Les vérifications réalisées sont des tests défensifs locaux et une revue des contrôles de la cible. Une mise en réseau du serveur privé nécessiterait une étude des sessions, de TLS, de la journalisation et des autorisations d’exploitation.
