# Collector.shop

POC du bloc 3 « Superviser et assurer le développement des applications logicielles » (CESI, Mastère MAALSI).

Fonctionnalité métier : le changement de prix d'un article publie un événement `PriceChanged`, qui déclenche la notification des acheteurs qui suivent l'article et l'analyse par le service anti-fraude (alerte au back-office).

## Structure du monorepo

| Dossier | Contenu |
|---|---|
| `services/` | Services NestJS : `catalogue-service`, `notification-service`, `fraud-service` (une base PostgreSQL par service) |
| `apps/` | Applications React : `front-office`, `back-office` |
| `packages/` | Code partagé, dont les contrats d'événements versionnés (`events`) |
| `infra/` | `terraform/` (cluster EKS) et `k8s/` (manifestes Kubernetes) |
| `tests/` | `acceptance/` (Cucumber.js) et `load/` (k6) |
| `.github/workflows/` | Pipeline CI/CD GitHub Actions |

## Prérequis

- Node.js 24 LTS (`.nvmrc`), npm 11 ou plus
- Docker Desktop

## Branches (Gitflow)

`main` (production), `develop` (intégration, branche par défaut), `feature/*`, `release/x.y.z` (conservées), `hotfix/*`.
