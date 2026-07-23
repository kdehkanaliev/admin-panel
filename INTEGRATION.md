# Statistics bo'limi — integratsiya qo'llanmasi

Backend va frontend mustaqil ishlab chiqildi. Eski fayllarga tegilmagan — faqat yangi
fayllar qo'shilgan. Quyidagi 3 ta qo'lda qadam bilan chap menyuga "Statistics"
bo'limi ulanadi.

## Yangi fayllar

| Fayl | Maqsad |
|---|---|
| `src/lib/statsApi.ts` | `/api/admin/stats/...` endpointlari uchun typed client |
| `src/components/NavStatsLink.tsx` | Chap menyuga qo'shiladigan bitta link komponenti |
| `src/pages/GameStats.tsx` | Yangi sahifa — grafiklar, jadvallar, filterlar |

Backendda oldingi qadamda qo'shilgan fayllar:
- `src/models/GamePlayEvent.js`
- `src/middleware/gamePlayTracker.js`
- `src/middleware/gameTypePlayTracker.js`
- `src/controllers/admin/gameStatsController.js`
- `src/routes/admin/gameStatsRoutes.js`

## Integratsiya (3 ta qo'lda tahrirlash)

### 1) `src/App.tsx` — route qo'shish

Import satrini qo'shing (Dashboard importi yoniga):

```tsx
import { GameStats } from '@/pages/GameStats';
```

Route blokining istalgan joyiga qo'shing (masalan, `/scenes` routeidan keyin):

```tsx
<Route
  path="/stats/games"
  element={
    <ProtectedRoute>
      <GameStats />
    </ProtectedRoute>
  }
/>
```

### 2) `src/components/Layout.tsx` — chap menyuga link qo'shish

Importlar yoniga:

```tsx
import { NavStatsLink } from '@/components/NavStatsLink';
```

`navigation` massivining istalgan joyiga yangi obyekt qo'shing
(masalan, Dashboard'dan keyin):

```tsx
const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Users", href: "/users", icon: Users },
  // ... boshqa bo'limlar ...
  { name: "Statistics", href: "/stats/games", icon: BarChart3 }, // <-- yangi
];
```

Yoki `navigation.map(...)` dan keyin darhol, `<nav>` ichiga qo'lda:

```tsx
{navigation.map((item) => { /* ... */ })}
<NavStatsLink href="/stats/games" label="Statistics" />
```

> Eslatma: `BarChart3` icon `lucide-react` dan — Layout.tsx dagi importlarga
> `BarChart3` ni ham qo'shib qo'ying.

### 3) `src/main.tsx` yoki `src/App.tsx` — AppRoutes ichida `GameStats`
   sahifasini route qilib ulang (1-qadamda aytilganidek).

## Natija

Chap menyuda yangi **Statistics** tugmasi paydo bo'ladi. Unga bosilganda:

- **Overview** kartochkalari: jami ochilishlar, noyob foydalanuvchilar,
  top o'yin turi, vaqt oralig'i
- **Plays over time** — kunlik/haftalik/oyilik bar-grafik
- **Plays by game type** — har bir o'yin turi bo'yicha ochilishlar soni
- **Plays by difficulty** — easy/medium/hard bo'yicha
- **Top games** — eng ko'p ochilgan o'yinlar (limit 1..50)
- **Recent play events** — oxirgi 50 ta real-time event

Filterlar: days (1..365), granularity, gameType, gameKey, userId.
