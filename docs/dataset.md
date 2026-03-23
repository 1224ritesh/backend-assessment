# Seed Dataset

This project uses Prisma seed data from `apps/api/prisma/seed.ts`.

## Seeded Users

All users use password `password123`.

| Role    | Name            | Email                      | Country |
| ------- | --------------- | -------------------------- | ------- |
| ADMIN   | Nick Fury       | nickfury@example.com       | null    |
| MANAGER | Captain Marvel  | captainmarvel@example.com  | INDIA   |
| MANAGER | Captain America | captainamerica@example.com | AMERICA |
| MEMBER  | Thanos          | thanos@example.com         | INDIA   |
| MEMBER  | Thor            | thor@example.com           | INDIA   |
| MEMBER  | Travis          | travis@example.com         | AMERICA |

## Seeded Domain Data

- Restaurants: 4 (2 in INDIA, 2 in AMERICA)
- Menu items: seeded under each restaurant
- Payment methods: seeded for each user
- Carts: pre-populated for selected members

## Notes

- Public signup is intentionally removed for this assessment flow.
- Use seeded users to validate role and country access behavior.
