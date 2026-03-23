# Architecture And Design

## 1. Solution Scope

The solution is a role-aware food-ordering platform with:

- authentication and session handling,
- country-scoped authorization,
- cart and checkout lifecycle,
- GraphQL APIs for web and external API testing.

## 2. Repository Layout

- `apps/api`: NestJS GraphQL API and Prisma data access
- `apps/web`: Next.js frontend and BFF routes
- `docs`: submission resources (API collection, dataset, architecture)

## 3. System Components

### API Layer

- NestJS modules by domain: auth, restaurants, menu-items, carts, orders, payments
- GraphQL code-first schema with a single endpoint (`/graphql`)
- request validation using class-validator DTOs

### Data Layer

- PostgreSQL as the primary datastore
- Prisma as ORM and migration tooling
- seeded data for deterministic local testing

### Web Layer

- Next.js app router UI
- Apollo client integration through backend GraphQL APIs
- auth routes for session and token handling in the web app

## 4. Security Design

### Authentication

- JWT access tokens for API access
- refresh token rotation backed by `auth_sessions`
- access token blacklist on logout for immediate revocation behavior

### Authorization

- CASL policy checks at resolver level
- country-scoped data access for manager/member roles
- admin-level global access where required by business rules

## 5. Domain Design

### Cart And Checkout

- cart is user-owned and mutable through dedicated cart mutations
- checkout (`placeOrder`) uses server-side cart state and selected payment method
- order totals and line items are derived on server side to avoid client-side tampering

### Orders

- role-aware visibility model:
  - admin: global
  - manager: country-scoped
  - member: own orders
- cancellation policies are enforced in service logic and policy checks

## 6. Operational Flow

1. User authenticates and obtains session tokens.
2. User browses restaurants/menu under authorization scope.
3. User updates cart and selects payment method.
4. User places order.
5. API validates access and business constraints, persists order, and returns normalized order payload.

## 7. Non-Functional Characteristics

- modular backend boundaries for maintainability
- deterministic local setup with Docker + Prisma seed
- typed contracts end-to-end (TypeScript + GraphQL + Prisma)

## 8. Review Resources

- Postman collection: `docs/api.postman_collection.json`
- Dataset documentation: `docs/dataset.md`
