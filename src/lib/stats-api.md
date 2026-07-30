# Tracking opens for backend-less games

Use this endpoint to register opens for dynamic games that don't exist in the backend database:

## `POST /api/stats/track`

**Body:**
```json
{
  "identifier": "my_game_type",
  "name": "My Game Type"
}
```

**Header:** `Authorization: Bearer <token>`

**What it does:**
- Creates/updates the game type in the `GameType` collection (increments `opens`)
- Records today's open count in `DailyOpen`
- If the game type already exists, it just increments `opens` (no duplicates)

**When to call:**
Every time a user opens a dynamic game (e.g. chain_word, audio_choice, car_game, or any other game not stored in the backend).

**Frontend example:**
```ts
await fetch('/api/stats/track', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  },
  body: JSON.stringify({ identifier: 'my_game', name: 'My Game' }),
});
```

---

Viewing statistics:
- `GET /api/game-types/statistics` — all-time totals
- `GET /api/game-types/statistics/daily?from=YYYY-MM-DD&to=YYYY-MM-DD` — filtered by date range
