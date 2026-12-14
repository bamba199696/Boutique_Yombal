# Yombal

Logiciel de gestion de boutique (prêt-à-porter, chaussures, maroquinerie, accessoires) : chaque commerçant s'inscrit, crée sa boutique et la gère depuis une interface web et mobile.

- Conception : `docs/superpowers/specs/2026-12-10-yombal-design.md`
- Plan en cours : `docs/superpowers/plans/2026-12-10-yombal-p1-fondations.md`

## Ce que fait l'application

- **Inscription en un écran** : nom de la boutique, votre nom, e-mail, mot de passe. Monnaie, TVA et fuseau horaire viennent du pays ; seul « Autre pays » demande la monnaie. L'adresse e-mail se confirme ensuite par un lien (bandeau sur l'accueil). Sur un téléphone déjà utilisé, la reconnexion ne demande que le mot de passe.
- **Comptes des employés** (code boutique + identifiant + mot de passe), 5 rôles et leurs droits ; journal d'audit ; console opérateur.
- **Catalogue et stock** : tailles et couleurs, coût moyen pondéré, inventaire, pertes, statuts (rupture, bientôt épuisé, dormant, jamais vendu), photos ; fiche article avec marge, taux, coefficient et ventes de l'année.
- **Caisse et ventes** : paiement fractionné, monnaie à rendre, crédit et avoir client, client qui paie en devise (montant au taux du jour, figé sur le reçu), reçu PDF, retours, annulation du jour, paiement en ligne PayDunya.
- **Achats et fournisseurs** : réceptions multidevises au taux figé, frais d'approche répartis dans le coût, paiements et dettes fournisseurs.
- **Dépenses** multidevises, par type.
- **Pilotage** : accueil du jour (ventes, encaissements, stock, mois comparé à l'an dernier, objectif à date) ; Analyses (périodes au choix, comparaison à date comparable, mois par mois, compte de résultat, catégories, vendeurs et commissions, moyens de paiement, articles, dépenses, clients, valeur et couverture du stock) ; exports CSV pour Excel.
- **Import du classeur Excel** de gestion dans une boutique vide : aperçu sans rien enregistrer, lignes écartées expliquées, totaux identiques au classeur.
- **Agent de vente WhatsApp** (voir plus bas) et **guide** intégré.
- Isolation stricte entre boutiques par la sécurité par ligne de PostgreSQL (RLS).

Pas encore faits (phases suivantes du cahier des charges) : récompenses de fidélité et campagnes, réassort intelligent, prévisions.

**Mise en ligne gratuite : voir `docs/deploiement.md`** (tests sur Vercel + Neon, exploitation sur Render + Neon ou sur un serveur Oracle).

## Prérequis

Node.js 22, PostgreSQL 16, Google Chrome (pour les tests de bout en bout).

## Installation (développement)

```bash
npm install
sudo -u postgres bash scripts/db-setup.sh      # rôles yombal_owner / yombal_app, bases dev, test et e2e
cp .env.example .env                          # puis adapter si besoin
npm run db:migrate                            # applique les migrations (rôle propriétaire)
npx tsx scripts/create-operator.ts vous@exemple.com "Équipe Yombal"   # compte opérateur (facultatif)
npm run dev                                   # http://localhost:3000
```

Sans `BREVO_API_KEY` ni `SMTP_URL`, les e-mails (vérification, réinitialisation) sont écrits dans le dossier `.mail/` : ouvrez le dernier fichier pour trouver le lien.

## Tests

```bash
npm test             # moteur de calcul et services, contre une vraie base PostgreSQL (yombal_test)
npm run test:e2e     # parcours complets dans Chrome (construit l'application, base yombal_e2e)
npm run typecheck
```

## Organisation du code

| Dossier | Rôle |
|---|---|
| `src/core` | Moteur de calcul pur (montants, devises, valeurs par défaut, dates), sans base ni interface |
| `src/db` | Schéma Drizzle, migrations SQL (dont la politique RLS), connexion `withShop` |
| `src/server` | Services métier : authentification, boutiques, employés, devises, paramètres, audit, opérateur |
| `src/app` | Écrans Next.js et actions serveur (fines : elles appellent les services) |
| `src/ui` | Composants d'interface |
| `src/i18n/fr.ts` | Textes de l'interface |
| `tests` | `core` (unitaires), `integration` (services + base), `e2e` (navigateur) |

## Règles à respecter pour la suite

- Toute nouvelle table propre à une boutique porte `shop_id`, active et force la RLS, et reçoit la politique `tenant_isolation` (un test le vérifie automatiquement).
- Les montants passent par `src/core/money.ts` (décimal exact, arrondi 0,5 loin de zéro à la devise).
- Toute écriture dans une table de boutique ajoute une ligne au journal d'audit, dans la même transaction.

## Paiement en ligne (PayDunya)

- `SECRETS_KEY` (32 octets en base64, `openssl rand -base64 32`) chiffre les clés marchand de chaque boutique. La garder précieusement.
- L'administrateur copie ses quatre clés PayDunya dans **Paramètres › Paiement en ligne** (mode test ou réel).
- **Encaisser** crée une demande : QR code, lien WhatsApp, passage à « payé » automatique (notification signée de PayDunya et relecture du statut toutes les 3 s).
- PayDunya doit pouvoir joindre `APP_URL` en https pour envoyer ses notifications ; sans cela, l'écran du vendeur relit quand même le statut.
- Tests de bout en bout : un faux PayDunya local (`tests/e2e/fake-paydunya.ts`) remplace l'API.

## Agent de vente WhatsApp

Le client écrit au numéro de la boutique ; l'agent (Claude, par l'API d'Anthropic) cherche dans le catalogue, montre les photos, prend la taille, la livraison, puis envoie un bouton de paiement PayDunya. Après paiement, le client reçoit sa confirmation et son reçu PDF ; la commande apparaît dans **WhatsApp › Commandes** (« Payée, à livrer »).

Côté serveur (`.env`) : `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `ANTHROPIC_API_KEY` (voir `.env.example`). Côté Meta : abonner l'application au webhook `https://<domaine>/api/whatsapp/webhook` (champs `messages` et `smb_message_echoes`). Côté boutique : **WhatsApp › Réglages** (identifiant du numéro, du compte WhatsApp Business, jeton d'accès permanent, puis l'agent, les frais et zones de livraison, les plafonds).

Essais avec le vrai modèle (conversations en français, wolof, anglais, marchandage, injection) : `npm run eval:agent` une fois la clé posée dans `.env` ; le fil de chaque essai est écrit dans `.eval/` pour relecture.

## Sauvegardes

```bash
# chaque nuit à 2 h 30, 14 jours gardés
30 2 * * * BACKUP_DATABASE_URL=postgres://yombal_backup:…@localhost:5432/yombal BACKUP_DIR=/var/backups/yombal /chemin/yombal/scripts/backup-db.sh
# restauration
pg_restore --no-owner --dbname=yombal_restaure /var/backups/yombal/yombal-AAAAMMJJ-HHMMSS.dump
```

## Sécurité

Voir `docs/securite.md` : les 20 points vérifiés, avec le code et les tests qui les prouvent.
