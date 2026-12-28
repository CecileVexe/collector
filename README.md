# Collector.shop

POC du site Collector.

Fonctionnalité métier choisie : le changement de prix d'un article publie un événement `PriceChanged`, qui déclenche la notification des acheteurs qui suivent l'article et l'analyse par le service anti-fraude (alerte au back-office).

## Structure du monorepo

| Dossier | Contenu |
|---|---|
| `services/` | Services NestJS : `catalogue-service`, `notification-service`, `fraud-service` (une base PostgreSQL par service) |
| `apps/` | Applications React : `front-office`, `back-office` |
| `packages/` | Code partagé : `events` (contrats d'événements versionnés), `service-kit` (authentification, base de données, RabbitMQ pour les services), `web-kit` (client HTTP, connexion Keycloak, composants communs pour les fronts) |
| `infra/local/` | Environnement local : docker compose, initialisation PostgreSQL, RabbitMQ, royaume Keycloak, script de connexion PKCE |
| `infra/` | `terraform/` (cluster EKS) et `k8s/` (manifestes Kubernetes) |
| `tests/` | `acceptance/` (Cucumber.js) et `load/` (k6) |
| `.github/workflows/` | Pipeline CI/CD GitHub Actions |

## Prérequis

- Node.js 24 LTS (`.nvmrc`), npm 11 ou plus
- Docker Desktop (lancé sur Windows)
- Git Bash sous Windows (les commandes ci-dessous sont en bash)

## Lancer le projet en local

### 1. Installer et compiler

Toujours à la **racine** du dépôt (jamais dans un dossier de service ou d'app) :

```bash
npm install
npm run build
```

### 2. Créer les fichiers `.env`

```bash
cp .env.example .env
while grep -q change-me .env; do sed -i "0,/change-me/s//$(openssl rand -hex 16)/" .env; done

for s in catalogue fraud notification; do
  d=services/$s-service; U=$(echo $s | tr a-z A-Z)
  cp $d/.env.example $d/.env
  sed -i "s/${U}_DB_PASSWORD/$(grep ^${U}_DB_PASSWORD= .env | cut -d= -f2)/; s/${U}_MQ_PASSWORD/$(grep ^${U}_MQ_PASSWORD= .env | cut -d= -f2)/" $d/.env
done
```

Le `.env` contient tous les mots de passe (bases, RabbitMQ, Keycloak, utilisateurs de test) ; chaque service reçoit les siens dans son propre `.env`. Ces fichiers ne doivent jamais être commit.

### 3. Démarrer l'infrastructure

```bash
docker compose up # -d pour ne pas avoir les logs
docker compose ps
```

Attendre que `postgres` et `rabbitmq` soient `healthy` et que Keycloak répond :

```bash
curl -s localhost:8080/realms/collector/.well-known/openid-configuration | head -c 80
```

### 4. Créer les tables (première fois et après chaque `docker compose down -v`)

```bash
for s in catalogue fraud notification; do (cd services/$s-service && npm run migrate:local); done
```

### 5. Lancer les services (un terminal par service)

```bash
cd services/catalogue-service && npm run start:local      # http://localhost:3010
cd services/fraud-service && npm run start:local          # http://localhost:3020
cd services/notification-service && npm run start:local   # http://localhost:3030
```

Vérification : `curl -s localhost:3010/health/ready` doit répondre `{"status":"ok","database":"up"}`.

### 6. Lancer les fronts (un terminal chacun)

```bash
npm run dev -w @collector/front-office   # http://localhost:3000
npm run dev -w @collector/back-office    # http://localhost:3001
```

### 7. (Optionnel) Insérer les données de démonstration

```bash
(cd services/catalogue-service && npm run seed:local)
(cd services/notification-service && npm run seed:local)
```

Insère 35 articles (vendus par `alice` et `bob`, répartis dans les 5 catégories) et quelques abonnements (`bob` suit deux articles d'`alice`).

Avec Docker : `docker compose --profile app --profile seed up -d --build`.

## Option : tout lancer dans Docker

Chaque service et chaque front a son propre `Dockerfile`. Pour lancer toute l'application en conteneurs :

```bash
docker compose --profile app up --build
```

Les migrations s'exécutent automatiquement (conteneurs `*-service-migrate`) avant le démarrage de chaque service. Les adresses sont les mêmes qu'en local (3000, 3001, 3010, 3020, 3030).

Reconstruire et relancer un seul service après une modification :

```bash
docker compose --profile app up --build fraud-service
```

Arrêter l'application : `docker compose --profile app down`.

## Adresses et comptes

| Élément | Adresse | Accès |
|---|---|---|
| Front office | http://localhost:3000 | `alice` ou `bob` (rôle `utilisateur`) |
| Back office | http://localhost:3001 | `admin-test` (rôle `admin`) |
| Keycloak  | http://localhost:8080 | `admin` / `KEYCLOAK_ADMIN_PASSWORD` |
| RabbitMQ (interface) | http://localhost:15672 | `RABBITMQ_ADMIN_USER` / `RABBITMQ_ADMIN_PASSWORD` |
| Mailpit (emails reçus) | http://localhost:8025 | — |
| catalogue-service | http://localhost:3010 | API |
| fraud-service | http://localhost:3020 | API |
| notification-service | http://localhost:3030 | API |

Les mots de passe des utilisateurs de test sont dans le `.env`.

Pour obtenir un jeton sans front (tests d'API) : `bash infra/local/scripts/pkce-login.sh` (jeton enregistré dans `.tokens/`).

## Tests

```bash
npm test                    # tests unitaires de tous les projets
npm run test:integration    # tests d'intégration ( /!\ Docker Desktop doit être lancé)
npm run verify              # build des paquets + lint + tests unitaires + tests d'intégration
```

## Branches (Gitflow)

`main` (production), `develop` (intégration, branche par défaut), `feature/*`, `release/x.y.z` (conservées), `hotfix/*`. Toute fusion vers `develop` ou `main` passe par une pull request avec la CI verte (`CI OK`).
