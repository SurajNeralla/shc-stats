# SKYHIGH CRICKET
> **EVERY BALL. EVERY RUN. EVERY MOMENT.**

SKYHIGH CRICKET is a professional, broadcast-grade cricket scoring and match management web application built with React, TypeScript, Vite, Tailwind CSS, Recharts, and Supabase.

---

## 🌟 Key Capabilities

### 1. Centralized Cricket Scoring Engine (Single Source of Truth)
- **Zero Calculation Drift**: Match state, scorecards, batting statistics, bowling statistics, commentary, Worm graphs, and Manhattan charts are all **deterministically recalculated from the raw chronological sequence of ball events**.
- **Undo & Edit**: Undo deliveries or edit any delivery in history with instant complete recalculation of overs, strike rates, bowling economies, maidens, fall of wickets, partnerships, and match results.
- **Accurate Cricket Rules**:
  - Wides (do not increment legal balls; do not count as batter ball faced; charged to bowler).
  - No-balls (do not increment legal balls; count as batter ball faced; free-hit trigger).
  - Byes & Leg Byes (count as legal balls; count as batter balls faced; **0 runs charged to bowler**).
  - Run Outs (team wicket incremented, **0 wickets credited to bowler**).
  - Bowler wickets (Bowled, Caught, Caught & Bowled, LBW, Stumped, Hit Wicket).
  - Strike rotation (odd runs, end of over 6th ball, incoming batter replacement).

### 2. Live Broadcast Scoring Interface
- Large touch-friendly single-hand keypad for mobile and turf scorers (`0`, `1`, `2`, `3`, `4`, `5`, `6`, `WICKET`, `WIDE`, `NO BALL`, `BYE`, `LEG BYE`).
- Real-time strike rate, economy rate, required run rate, and ball-by-ball commentary.
- Over-completion detection and bowler change prompt.
- Free-hit indicator banner.
- Wicket fall modal with all 10 dismissal methods, fielders, and incoming batter selection.

### 3. Dedicated Live Stats Page
- Auto-updated after every delivery.
- Comprehensive batting tables with Strike Rates, Highest Scores, boundaries, and not-out status.
- Comprehensive bowling figures, completed overs, maidens, conceded runs, and economies.
- Match leaderboards: Most Runs, Highest Score, Best Strike Rate, Most Wickets, Best Economy.
- Filterable by entire match, innings, or team.

### 4. Broadcast Analytics (Recharts)
- **Manhattan Chart**: Runs per over with wicket highlights.
- **Worm Graph**: Cumulative score curve comparing Team A vs Team B.
- **Run Rate Graph**: Over-by-over CRR progression.
- **Partnership Graph**: Visual progression of all partnerships.

### 5. Multi-Step Match Creation
- Step 1: Match Details (T10, T20, ODI, Test, Custom; Leather, Tennis, Turf, Box, Gully cricket).
- Step 2: Team selection with logos, squads, captain and keeper assignment.
- Step 3: Match settings (Overs, Wickets, Bowler limits, Powerplay, Free-hit toggle).
- Step 4: Coin toss and opening striker, non-striker, and bowler selection.

### 6. Scorecard Exports & Social Sharing
- **PDF Scorecard**: Vector broadcast PDF generated via `jsPDF`.
- **Image Scorecard**: High-resolution PNG generated via `html2canvas`.
- **WhatsApp Share**: One-click formatted match scorecard message.
- **Public Spectator View**: Read-only spectator link (`/#/match/:id/live`).

### 7. Offline-First PWA Architecture
- Fully functional without an internet connection using **IndexedDB**.
- Automatic sync queue that uploads events when connection returns.
- Deduplication safety with unique event IDs and sequence numbers.

---

## 🛠️ Technology Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide React
- **Engine**: Pure TypeScript modular cricket calculators (`src/engine/`)
- **Visuals & Charts**: Recharts, Canvas-Confetti
- **Exports**: jsPDF, html2canvas
- **Offline / Storage**: IndexedDB (`idb`), PWA Service Worker
- **Cloud Backend**: Supabase PostgreSQL, Row Level Security (schema in `supabase/schema.sql`)

---

## 🚀 Getting Started

### 1. Run Development Server
```bash
npm run dev
```

### 2. Run Engine Test Suite (14 Cricket Rules Tests)
```bash
npx tsx tests/engine.test.ts
```

### 3. Build for Production
```bash
npm run build
```

---

## 🔒 Supabase Cloud Setup (Optional)
To connect your own Supabase project:
1. Create a Supabase project at [supabase.com](https://supabase.com).
2. Run the SQL script located in `supabase/schema.sql` inside your Supabase SQL editor.
3. Create a `.env` file in the project root:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```
If credentials are not supplied, SKYHIGH CRICKET operates smoothly in **Offline-First Local Adapter Mode** with full IndexedDB persistence.

