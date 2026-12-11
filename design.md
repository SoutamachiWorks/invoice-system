# Design System Spec - Pagaro Invoice (Futuristic Matte Crimson Edition)

Extracted and adapted from the user-supplied dark dashboard reference (`media_1797003718042_80404130.jpg`) for **Pagaro Konveksi**, preserving Pagaro's **Crimson Red** brand identity, full Light/Dark mode parity, and strict `antislop` + KISS operational cashier rules.

> **Design Read:** Operational cashier and invoice web app for Pagaro Konveksi, using a dark matte-obsidian framed workspace with brushed-metallic card depth, disciplined crimson red accents, and smooth atmospheric motion (plus a matching architectural light mode), dial `ENERGY 2 / RHYTHM 2 / MOTION 2`.

---

## 1. CSS Design Tokens (`:root` & `.dark`)

```css
:root {
  /* Typography */
  --font-sans: "Plus Jakarta Sans", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace;

  /* Light Mode (Architectural Matte Silver) */
  --bg-shell: #ececef;
  --bg-canvas: #f7f7f9;
  --bg-surface: #ffffff;
  --bg-surface-elevated: #ffffff;
  --bg-subtle: #f1f1f4;
  --border-default: #e2e2e8;
  --border-strong: #d1d1da;
  --text-primary: #111114;
  --text-secondary: #52525b;

  /* Brand Crimson */
  --brand-red: #c81e1e;
  --brand-red-strong: #991b1b;
  --brand-red-soft: rgba(200, 30, 30, 0.1);
  --brand-border: rgba(200, 30, 30, 0.32);

  /* Radii (R-11 deliberate scale) */
  --radius-sm: 6px;   /* status badges */
  --radius-md: 10px;  /* buttons, inputs, icon wells */
  --radius-lg: 14px;  /* cards, modals */
  --radius-xl: 18px;  /* framed desktop workspace shell */
}

.dark {
  /* Dark Mode (Reference-Matched Matte Obsidian) */
  --bg-shell: #070709;
  --bg-canvas: #0d0d11;
  --bg-surface: #131318;
  --bg-surface-elevated: #18181f;
  --bg-subtle: #1c1c24;
  --border-default: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.14);
  --text-primary: #f4f4f6;
  --text-secondary: #9a9aa6;

  /* Brand Crimson (High-contrast on obsidian) */
  --brand-red: #ef4444;
  --brand-red-strong: #dc2626;
  --brand-red-soft: rgba(220, 38, 38, 0.16);
  --brand-border: rgba(239, 68, 68, 0.36);
}
```

---

## 2. Visual Language & Anti-Slop Guardrails

1. **Framed Desktop Shell:**
   - Outer background (`--bg-shell`) holds the left sidebar (`248px` expanded / `76px` collapsed) and a rounded, hairline-bordered main workspace container (`--bg-canvas`, `rounded-[18px]`, `1px solid var(--border-default)`).
   - Inside the top of the workspace container sits a compact header bar with breadcrumb (`Pagaro / Ringkasan`), live Online/Offline + sync indicator, `Sync Sekarang` button, and Admin chip.
2. **Brushed-Metallic Matte Cards (Zero Glassmorphism Overload, R-10/R-12/R-13):**
   - Dark mode cards use a subtle top-to-bottom obsidian gradient (`#17171E` -> `#111116`), crisp `1px` hairline border, and a faint `inset 0 1px 0 rgba(255,255,255,0.06)` top edge highlight.
   - **Glow Dose Cap (R-13):** Only the primary focal KPI card (**Total Omzet Bulan Ini**) and the active sidebar item carry a restrained crimson edge sheen. All other cards stay matte and calm.
   - Compact `36x36px` recessed icon wells inside KPI cards (`rounded-[10px]`, subtle border) using functional `lucide-react` icons only.
3. **Active Sidebar Pill:**
   - Replaces the flat solid red block with a sleek crimson-to-obsidian horizontal sheen (`linear-gradient(90deg, rgba(220,38,38,0.28) 0%, rgba(127,29,29,0.14) 55%, rgba(255,255,255,0.04) 100%)`) + crisp left/top crimson border and high-contrast label, surviving both expanded and icon-only collapsed states.
4. **Real Data Visualizations on Dashboard (Zero Fake Metrics, R-17/C-5):**
   - **3 Real KPI Cards:** Total Omzet Bulan Ini (focal crimson sheen), Total Uang Masuk (Cashflow), Total Sisa Piutang. Sub-labels display real counts (`X nota`, `Y transaksi`), never invented `+10%` deltas.
   - **2-Column Visual Summary Row (adapted from reference middle row):**
     - Left: **Status Pembayaran** SVG ring chart showing real proportions of `Lunas` (emerald), `DP` (amber), and `Belum Bayar` (crimson), with an honest empty state when there are 0 invoices.
     - Right: **Pesanan per Kategori** horizontal metallic-sheen progress bars (`Sablon Saja`, `Sablon + Kaos`, `Jersey`, `Bordir`, `Lainnya`) showing real pcs/order counts for the selected month.
   - **Bottom Operational Section:** Actionable lists (**Antrean & Produksi Aktif** and **Nota Belum Lunas**) so cashiers open any nota in 1 click.
5. **Default Theme & Parity (R-21/R-34):**
   - Default initial theme switches to **Dark** to match the futuristic obsidian-crimson direction, while keeping the 1-click **Mode Terang / Gelap** toggle working across every screen, modal, and state.
   - **Invoice Receipt Canvas (`InvoicePreview.tsx`):** Intentionally stays crisp white ink-saving paper (`680px` desktop layout) in both themes so PNG/WhatsApp/PDF/Print outputs remain sharp and economical.
6. **Motion & Ambient Background (`MOTION 2`, R-19/R-39):**
   - **Ambient Background:** Slow, GPU-composited crimson-obsidian light drift (`16s ease-in-out infinite alternate`) behind the framed desktop shell and login brand panel, paired with an accessible **Jeda / Jalankan Animasi** pause control (`R-39`) and automatic stop under `prefers-reduced-motion: reduce`.
   - **UI/UX Micro-Motion:** 220ms route view transitions (`opacity + translateY`), 200ms modal enter transitions, tactile button press (`active:scale-[0.98]`), subtle card hover lift, and smooth 500ms SVG ring & category bar transitions.
7. **Mobile Layout (`antislop-layoutmobile`, R-03):**
   - Outer desktop frame padding collapses to `0` on phone screens so content uses the full viewport width.
   - Grids reflow cleanly across 3 states: 1 column on phone (`<640px`), 2 columns on tablet (`640px-1024px`), full multi-column on desktop (`>=1024px`).
   - All buttons, nav tabs, and inputs maintain `>=44px` tap targets (`min-h-11`), with safe-area bottom nav padding (`pb-24 lg:pb-8`) and zero horizontal overflow.
