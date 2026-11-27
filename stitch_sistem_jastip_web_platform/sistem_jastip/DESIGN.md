---
name: Sistem Jastip
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#3e4947'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#6e7977'
  outline-variant: '#bdc9c6'
  surface-tint: '#006a63'
  primary: '#005c55'
  on-primary: '#ffffff'
  primary-container: '#0f766e'
  on-primary-container: '#a3faef'
  inverse-primary: '#80d5cb'
  secondary: '#904d00'
  on-secondary: '#ffffff'
  secondary-container: '#fe932c'
  on-secondary-container: '#663500'
  tertiary: '#0047bf'
  on-tertiary: '#ffffff'
  tertiary-container: '#1e5fe7'
  on-tertiary-container: '#e6e9ff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#9cf2e8'
  primary-fixed-dim: '#80d5cb'
  on-primary-fixed: '#00201d'
  on-primary-fixed-variant: '#00504a'
  secondary-fixed: '#ffdcc3'
  secondary-fixed-dim: '#ffb77d'
  on-secondary-fixed: '#2f1500'
  on-secondary-fixed-variant: '#6e3900'
  tertiary-fixed: '#dbe1ff'
  tertiary-fixed-dim: '#b4c5ff'
  on-tertiary-fixed: '#00174b'
  on-tertiary-fixed-variant: '#003ea8'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 3rem
    fontWeight: '700'
    lineHeight: 3.5rem
    letterSpacing: -0.025em
  headline-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 2.25rem
    fontWeight: '700'
    lineHeight: 2.75rem
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.75rem
    fontWeight: '600'
    lineHeight: 2.25rem
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.25rem
    fontWeight: '600'
    lineHeight: 1.75rem
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.125rem
    fontWeight: '600'
    lineHeight: 1.5rem
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 1rem
    fontWeight: '400'
    lineHeight: 1.5rem
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.875rem
    fontWeight: '400'
    lineHeight: 1.375rem
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.75rem
    fontWeight: '400'
    lineHeight: 1.125rem
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.875rem
    fontWeight: '600'
    lineHeight: 1.25rem
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.75rem
    fontWeight: '600'
    lineHeight: 1rem
    letterSpacing: 0.025em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.6875rem
    fontWeight: '700'
    lineHeight: 0.875rem
    letterSpacing: 0.05em
  numeric-currency:
    fontFamily: Plus Jakarta Sans
    fontSize: 1rem
    fontWeight: '600'
    lineHeight: 1.5rem
    letterSpacing: -0.01em
  numeric-code:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.875rem
    fontWeight: '500'
    lineHeight: 1.25rem
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-dense: 0.75rem
  margin: 2rem
  margin-compact: 1.5rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
  space-2xl: 3rem
---

## Brand & Style

The design system is engineered for a cross-border concierge purchasing platform (Jasa Titip Pre-order) that balances consumer trust with operational logistics rigor. The aesthetic blends **Modern Commerce** with **Precision Data Management**—bridging transactional transparency (handling large upfront customer funds) and high-density task execution (shopper batch aggregation, luggage quotas, customs calculations, and multi-currency payouts).

### Visual Character
- **Trust & Integrity:** Clear visual boundaries, authoritative color anchors, and structured tabular verification establish security for high-value escrow and prepayments.
- **Logistical Velocity:** Time-sensitive markers (countdown cutoff timers, cargo weight allocations, real-time FX conversions) communicate urgency without visual panic.
- **Utilitarian Clarity:** High contrast typography, tabular numeric alignments, and deterministic state indicators minimize administrative errors during on-the-ground overseas shopping.

### Design Principles
1. **Financial Legibility First:** Currency values (IDR and foreign benchmarks), 3-digit verification codes, and invoice timestamps receive dedicated optical weighting and fixed tabular geometry.
2. **Deterministic State Modeling:** Visual representations of order lifecycles strictly map to non-ambiguous state badges with distinct paired hues to prevent status misinterpretation.
3. **Structured Density:** Information density shifts seamlessly between airy consumer browse views (generous media cards, clean breakdown badges) and compressed administrative operations (data matrices, batch checklists, barcode/receipt reconciliations).

## Colors

The color architecture is built for strict WCAG AA contrast compliance across light-mode desktop workflows, ensuring effortless reading under varied operational conditions.

### Palette Roles
- **Primary (`#0F766E` - Deep Teal / Emerald):** Anchor color for trust, fiscal stability, confirmed transaction states, and primary transactional actions (checkout, verify deposit, authorize purchase).
- **Secondary (`#D97706` - Warm Amber / Ochre):** Visual highlight for time-sensitive elements, trip cutoff notices, limited luggage slot warnings, and pending actions requiring user intervention.
- **Tertiary (`#2563EB` - Clear Logistics Cobalt):** Operational tracking, flight/courier route metadata, transit waybill links, and logistical state transitions.
- **Neutral (`#0F172A` - Slate):** Anchored by deep slate for crisp typography, layered cool-grays (`#334155`, `#64748B`, `#94A3B8`) for secondary information, and stark canvas whites (`#FFFFFF`, `#F8FAFC`, `#F1F5F9`) for structured backdrops.

### Specialized Logistics & State Machine Hues
To support the 11-step lifecycle of cross-border pre-orders, functional semantic tokens are defined:
- **Pending Payment / Awaiting Shipping Payment:** Surface `#FFFBEB`, Border `#FDE68A`, Text `#B45309` (Amber).
- **Paid / Confirmed / Funds Escrowed:** Surface `#F0FDFA`, Border `#99F6E4`, Text `#0F766E` (Deep Teal).
- **Purchasing / Assigned to Traveler:** Surface `#EEF2FF`, Border `#C7D2FE`, Text `#4338CA` (Indigo).
- **In Transit / Freight Handover:** Surface `#F0F9FF`, Border `#BAE6FD`, Text `#0369A1` (Sky).
- **Arrived at Warehouse / Inspection Ready:** Surface `#FAF5FF`, Border `#E9D5FF`, Text `#7E22CE` (Violet).
- **Shipped / Domestic Tracking Active:** Surface `#F0FDFA`, Border `#A7F3D0`, Text `#065F46` (Emerald).
- **Delivered / Completed / Settled:** Surface `#ECFDF5`, Border `#6EE7B7`, Text `#047857` (Green).
- **Cancelled / Refunded / Out of Stock:** Surface `#FEF2F2`, Border `#FECACA`, Text `#B91C1C` (Rose).

## Typography

The typography leverages **Plus Jakarta Sans** across all levels. It provides clean contemporary geometry with high legibility for Indonesian and English alphanumeric combinations, alongside pristine rendering of complex numerical breakdowns.

### Tabular Formatting Rules
- **Monospaced Figures (`font-feature-settings: "tnum" 1`):** Mandatory for all financial pricing cards, aggregate admin shopping tables, currency conversions, tracking codes, and digital receipt breakdowns.
- **Slashed Zero (`font-feature-settings: "zero" 1`):** Applied to alphanumeric invoice serials, reference IDs, and verification codes to avoid confusion between `0` and `O`.
- **Hierarchical Readability:** Currency symbols (e.g., `Rp`, `¥`, `₩`) should sit at `font-weight: 500` adjacent to `font-weight: 700` numerals to establish instant value recognition.

## Layout & Spacing

The layout is built around a desktop-first 12-column grid designed for 1440px displays, scaling down cleanly to 1024px minimum desktop monitors.

### Layout Modes
1. **Catalog & Pre-order Storefront (1200px max-width container):**
   - Centered alignment with `margin: 2rem` canvas buffers.
   - 12 columns with standard `gutter: 1.5rem`.
   - Pre-order cards span 4 columns on large screens (3 per row) or 6 columns on intermediate viewports (2 per row).
2. **Operations Dashboard & Shopping Matrices (Fluid Full-Bleed Grid):**
   - Employs a fixed 260px administrative navigation rail alongside a fluid content workspace.
   - Uses `gutter-dense: 0.75rem` within data tables, checklist side-sheets, and packing list drawers to maximize visible row count without vertical exhaustion.
   - Global card padding strictly follows `space-md` (compact widgets) and `space-lg` (checkout cards, trip itineraries).

## Elevation & Depth

Visual hierarchy relies on crisp borders combined with subtle, cool-toned ambient shadows. High-gloss visual clutter is avoided to maintain administrative clarity.

### Depth Levels
- **Level 0 (Canvas Base):** Background surface `#F8FAFC`. Zero elevation, non-interactive.
- **Level 1 (Card & Section Containers):** Background `#FFFFFF`, border `1px solid #E2E8F0`, shadow `0 1px 3px 0 rgba(15, 23, 42, 0.05)`. Used for item listing cards, filter toolbars, and tabular data groupings.
- **Level 2 (Interactive Floating & Hover States):** Background `#FFFFFF`, border `1px solid #CBD5E1`, shadow `0 4px 6px -1px rgba(15, 23, 42, 0.08), 0 2px 4px -2px rgba(15, 23, 42, 0.04)`. Applied to active dropdown menus, item card hover states, and sticky calculation footers.
- **Level 3 (Modals & Overlays):** Background `#FFFFFF`, border `1px solid #E2E8F0`, shadow `0 20px 25px -5px rgba(15, 23, 42, 0.12), 0 8px 10px -6px rgba(15, 23, 42, 0.06)`. Applied to proof-of-purchase upload dialogs, item assignment flyouts, and invoice previews.
- **Level 4 (Toasts & Urgent Cutoff Notices):** Background `#0F172A` (or status equivalent), shadow `0 25px 50px -12px rgba(15, 23, 42, 0.25)`.

## Shapes

The geometric architecture uses `roundedness: 2` (base `0.5rem` / 8px border-radius), balancing the visual warmth of consumer shopping with the structured efficiency of logistics spreadsheets.

### Curvature Tokens
- **Base Components (`rounded`: 0.5rem / 8px):** Primary form fields, CTA buttons, table container wrappers, and badge chips.
- **Structural Containers (`rounded-lg`: 1rem / 16px):** Trip hero cards, modal windows, receipt summary panels, and luggage weight aggregate boxes.
- **Accents & Pills (`rounded-full`: 9999px):** Status chips, country origin tags, remaining quota indicators, and step counter node circles.

## Components

### 1. Pre-Order Item Card
- **Header:** Country of origin badge (flag icon + ISO country code e.g., `JP - Tokyo`) placed at the top-left; Trip Status Chip (`Open Pre-order`, `Closing Soon`) placed at the top-right.
- **Media Asset:** 1:1 aspect ratio image container with a subtle interior border (`#F1F5F9`) and lazy-load placeholder.
- **Metrics Panel:** 
  - Price block displaying local estimated IDR as primary figure, with underlying base retail price in native foreign currency (e.g., `¥3,500`).
  - Fee breakdown link (`Est. Jastip Fee & Duty included`).
- **Quota Indicator:** Linear track bar showing remaining slots (e.g., `8 / 15 slots booked`), turning from `#0F766E` to `#D97706` when availability is `< 20%`.
- **Card Footer:** Full-width "Titip Barang Ini" button or disabled "Kuota Penuh" button.

### 2. Order Stepper / Timeline (11 State Transitions)
- **Geometry:** Horizontal linear track for wide desktop views; transitions to stacked compact nodes with expandable detail logs for split-screen inspector panels.
- **State Nodes:**
  - *Completed Steps:* Solid `#0F766E` filled circle with white checkmark icon.
  - *Active Current Step:* Outlined `#0F766E` ring (2px) with an inner pulsating core dot and bold text label.
  - *Pending Future Steps:* `#E2E8F0` filled circle with `#64748B` numeral.
  - *Alert/Hold Step (e.g., Awaiting Shipping Payment):* Solid `#D97706` amber node with alert glyph.
- **State Log Attachment:** Each node contains metadata: timestamp, traveler notes, and associated airway bill/courier tracking link where applicable.

### 3. Admin Shopping List Aggregation Table
- **Header Actions:** Quick-filter bar by Destination Store (e.g., `Bic Camera Shinjuku`, `Don Quijote`), category, and assignment status.
- **Row Architecture:**
  - Column 1: Multi-select checkbox for batch processing.
  - Column 2: Compact thumbnail + SKU / Item Name + Variant specifications (Color, Size, Volumetric weight).
  - Column 3: Aggregated quantity tally (`Total: 14 pcs` across 8 buyers).
  - Column 4: Base Foreign Cost vs. Target Resale Margin.
  - Column 5: Checklist toggle (`Not Found`, `Substituted`, `Purchased`, `Receipt Linked`).
  - Column 6: Quick Action drawer trigger (Upload Overseas Receipt Proof).
- **Zebra Patterning:** Alternating `#FFFFFF` and `#F8FAFC` row backgrounds with `#F1F5F9` on row hover.

### 4. Digital Receipt (Kuitansi Digital)
- **Visual Design:** Clean ticket container with a faint serrated decorative top edge or double keyline border.
- **Header:** Platform crest, Official Receipt Number (monospace font), Transaction Verification Hash, and formatted issuance date.
- **Line Items:** Tabular breakdown of item subtotal, foreign exchange benchmark rate applied, standardized jastip handling fee, domestic delivery buffer, and 3-digit unique payment code.
- **Integrity Marker:** Monochromatic QR code pointing to verifiable platform verification endpoint with a cryptographic status stamp (`LUNAS - TERVERIFIKASI`).

### 5. Form Inputs & Financial Fields
- **Dual-Currency Input Group:** Single unified input containing foreign currency field (prefix `JPY ¥`) paired with auto-converting calculated IDR field (prefix `Rp`), showing active live conversion rate note underneath.
- **Weight / Volumetric Estimator:** Segmented slider input with instant calculation of luggage footprint against flight allowance limits.
- **Proof of Payment Upload Area:** Dashed dropzone (`2px dashed #CBD5E1`) turning to solid `#0F766E` on drag hover, with instant thumbnail preview and manual 3-digit unique code match verification field.

### 6. Urgent Notices & Alerts
- **Trip Cutoff Countdown:** Sticky contextual banner positioned below navigational bar with amber accent (`#FFFBEB` background, `#B45309` content, `#D97706` indicator icon) featuring a ticking countdown (`04 Jam : 22 Menit : 15 Detik`).
- **Quota Depletion Alert:** Floating toast notification indicating when an open trip hits capacity threshold.