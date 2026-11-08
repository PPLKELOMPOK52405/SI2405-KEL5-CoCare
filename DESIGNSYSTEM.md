# Co-Care Design System
**Platform Kolaborasi CSR & ESG — Design Reference v1.0**

> Dokumen ini adalah sumber kebenaran tunggal untuk seluruh keputusan visual Co-Care.  
> Baca ini sebelum menyentuh satu pun pixel. Jangan tebak — lihat di sini.

---

## 1. Identitas Produk

| Atribut | Nilai |
|---|---|
| **Nama produk** | Co-Care — CSR Collaboration Platform |
| **Tagline** | Kolaborasi Nyata, Dampak Berkelanjutan |
| **Bahasa UI** | Bahasa Indonesia (label, copy, placeholder) |
| **Karakter brand** | Warm editorial — bukan gov-like, bukan startup-gloss |
| **Audiens utama** | Tim CSR korporasi, yayasan/NGO, admin program |
| **Suasana visual** | Krem hangat + hijau sage + charcoal; minimalis, proporsional, tepercaya |

---

## 2. Antislop Dials

Dials ini mengatur "seberapa keras" desain berbicara. Simpan di kepala ketika memutuskan spacing, animasi, atau variasi layout.

| Dial | Nilai | Artinya untuk Co-Care |
|---|---|---|
| **ENERGY** | 2 / 4 | Seimbang. Tidak kaku seperti situs pemerintah, tidak hype seperti landing agensi. Editorial yang percaya diri. |
| **RHYTHM** | 2 / 4 | Konsisten dengan beberapa patahan. Kebanyakan section sejajar, tapi hero dan CTA boleh bernapas lebih lebar. |
| **MOTION** | 1 / 4 | Hover state + transisi halus saja. Tidak ada scroll-triggered animation, tidak ada parallax. |

---

## 3. Sistem Warna

### 3.1 Palet Identitas

```css
/* Palette primer */
--color-primary-green:  #536F50   /* Tombol utama, link penting, highlight teks, badge aktif */
--color-deep-green:     #354B36   /* Navbar, sidebar, footer link, CTA background, hover */
--color-soft-green:     #E2E9DE   /* Badge, panel status, chip aktif, hover chip */
--color-pale-green:     #F0F3EC   /* Latar sekunder ringan, hover tint */
--color-warm-cream:     #F1E9E0   /* Latar halaman utama (body background) */
--color-white:          #FFFFFF   /* Card, modal, form, permukaan konten */
--color-charcoal:       #191C1D   /* Heading dan teks utama */
--color-muted-gray:     #77766F   /* Teks sekunder, metadata, label */
--color-border-neutral: #DDD5CB   /* Border, divider, pemisah elemen */
```

### 3.2 Mapped System Variables

Gunakan ini di CSS — jangan hardcode hex mentah:

```css
/* Backgrounds */
--bg-primary:       var(--color-warm-cream)   /* body */
--bg-secondary:     #E5DDD2                   /* latar alternatif lebih gelap */
--bg-surface:       #F8F5F0                   /* search bar, card nav, breadcrumb */
--bg-card:          var(--color-white)        /* card konten */
--bg-dark:          var(--color-deep-green)   /* CTA block, sidebar gelap */
--bg-dark-surface:  #273828                   /* sub-surface di dark bg */
--bg-dark-hover:    #1E2B1F                   /* hover di dark bg */

/* Text */
--text-primary:         var(--color-charcoal)  /* body text, heading */
--text-secondary:       var(--color-muted-gray)/* meta, sub-label */
--text-light:           #94938C                /* placeholder, faded */
--text-dark-primary:    #F1E9E0                /* teks di atas dark bg */
--text-dark-secondary:  #C3CEC0                /* teks sekunder di atas dark bg */

/* Accent */
--accent-green:          var(--color-primary-green)
--accent-green-hover:    var(--color-deep-green)
--accent-green-soft:     var(--color-soft-green)
--accent-green-tint:     var(--color-pale-green)
--accent-terracotta:     #A8654C   /* bookmark saved state, special callout */
--accent-gold:           #C09853   /* SDGs badge, nilai keuangan premium */
--accent-amber:          #D97706   /* peringatan, status pending */
--accent-blue:           #3B82F6   /* link eksternal, info state */
--accent-red:            #DC2626   /* error, hapus, danger */

/* Borders */
--border-color:   var(--color-border-neutral)  /* border standar */
--border-subtle:  #E8E2D9                       /* pemisah di dalam card */
--border-dark:    #405541                       /* border di dark surface */
```

### 3.3 Aturan Penggunaan Warna

| Konteks | Gunakan |
|---|---|
| Tombol primary | `--color-primary-green` bg + `#FFFFFF` text |
| Hover tombol primary | `--color-deep-green` bg |
| Tombol secondary | `--bg-surface` bg + `--border-color` border |
| Card biasa | `--bg-card` (#FFFFFF) |
| Card hero kiri | `--bg-surface` (#F8F5F0) |
| Latar halaman | `--bg-primary` (#F1E9E0) |
| Kicker/section tag | `--color-primary-green` text |
| Heading h1–h3 | `--text-primary` (#191C1D) |
| Teks body/meta | `--text-secondary` (#77766F) |
| CTA block bg | `--color-deep-green` |
| Badge green | `--color-soft-green` bg + `--color-primary-green` text |
| Badge dark | `--bg-dark` bg + `--bg-primary` text |

### 3.4 Yang Dilarang

- ❌ Gradient pada hero — gunakan foto + bg solid
- ❌ Warna baru di luar palet ini tanpa diskusi
- ❌ Text putih di atas `--bg-surface` atau `--bg-primary`
- ❌ Accent colors (terracotta, amber, blue) sebagai warna dominan — hanya aksen

---

## 4. Tipografi

### 4.1 Font Family

```css
--font-main: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
```

**Load dari Google Fonts:**
```html
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
```

> **Jangan ganti font ini.** User telah konfirmasi puas dengan Plus Jakarta Sans.

### 4.2 Skala Tipografi

| Level | Font-size | Weight | Line-height | Letter-spacing | Kelas / Konteks |
|---|---|---|---|---|---|
| **Hero H1** | `clamp(2.3rem, 3.8vw, 3.5rem)` | 700 | 1.12 | `-0.035em` | `.hero-main-heading` |
| **CTA H2** | `clamp(1.8rem, 3vw, 2.35rem)` | 700 | 1.25 | `-0.03em` | `.cta-heading` |
| **Section H2** | `clamp(1.6rem, 2.4vw, 2.2rem)` | 700 | — | `-0.03em` | `.section-editorial-title` |
| **Explore H1** | `clamp(2rem, 3.8vw, 3.2rem)` | 700 | — | `-0.04em` | `.explore-search-title` |
| **Discovery H2** | `1.35rem` | 700 | — | `-0.02em` | `.discovery-heading` |
| **Card title** | `1.12rem` | 700 | 1.35 | — | `.program-card-title` |
| **Carousel title** | `1rem` | 700 | 1.35 | — | `.popular-card-title` |
| **Body lead** | `1.05rem` | 400 | 1.65 | — | `.hero-lead-text` |
| **Body base** | `0.92rem` | 400 | — | — | `.section-editorial-subtitle` |
| **Body small** | `0.83–0.88rem` | 400–500 | 1.5 | — | Card description |
| **Meta / label** | `0.78–0.82rem` | 400–600 | 1.3–1.45 | — | `.metric-sub`, `.hero-proof-row` |
| **Kicker / tag** | `0.75–0.78rem` | 700 | — | `0.06em` | `.editorial-section-tag`, `.hero-editorial-kicker` |
| **Micro** | `0.68–0.72rem` | 600–700 | 1.2 | `0.04em` | Badge, label kolom, `.budget-label` |

### 4.3 Aturan Tipografi

- Heading selalu `letter-spacing` negatif (`-0.02em` sampai `-0.04em`) — memberi kesan kompak dan editorial
- Kicker/tag: **uppercase + letter-spacing positif (`0.04–0.06em`) + weight 700** — kontras dengan heading
- Teks di atas `--bg-dark` gunakan `--text-dark-primary` (#F1E9E0), bukan putih murni (#FFF)
- Jangan `font-style: italic` di UI produk — hanya untuk quote/testimonial bila ada
- Angka metrik: `font-variant-numeric: tabular-nums` + `letter-spacing: -0.04em`

---

## 5. Spacing Scale

Skala implisit yang digunakan di seluruh layout:

| Token | Nilai | Contoh penggunaan |
|---|---|---|
| `xs` | `0.25rem` (4px) | Gap ikon kecil, margin-top micro label |
| `sm` | `0.5rem` (8px) | Gap dalam badge, padding chip vertikal |
| `md` | `0.75rem` (12px) | Gap item nav, breadcrumb |
| `base` | `1rem` (16px) | Padding dalam card body, gap grid kecil |
| `lg` | `1.25rem` (20px) | Gap carousel, padding card footer |
| `xl` | `1.5rem` (24px) | Padding section, margin antar elemen major |
| `2xl` | `2rem` (32px) | Gap antar section dalam view |
| `3xl` | `2.5rem` (40px) | Padding discovery card |
| `4xl` | `3.5rem` (56px) | Padding hero kiri atas/bawah |
| `5xl` | `4rem` (64px) | Margin bawah showcase section |

### Aturan Spacing

- Section-to-section gap: `3.5rem–4.5rem` bottom margin
- Padding container (kiri/kanan): `1.5rem` default, `1.75rem` di header/breadcrumb
- Padding hero kiri: `4rem 3.5rem 3rem 4rem` (top right bottom left)
- Card body padding: `1.4rem`
- Card meta padding: `1rem 1.15rem 1.15rem`

---

## 6. Border Radius System

```css
--radius-sm:   8px     /* Input field, small card element, filter-select */
--radius-md:   14px    /* Search bar, filter panel, role option card */
--radius-lg:   20px    /* Card program, carousel item, floating card */
--radius-xl:   28px    /* Hero card, discovery card, metrics card, CTA block */
--radius-pill: 9999px  /* Tombol, badge, chip, nav-link, icon-button */
```

### Kapan Pakai Radius Apa

| Elemen | Radius |
|---|---|
| Semua tombol (`.btn`) | `--radius-pill` |
| Badge & chip | `--radius-pill` |
| Icon button (`.btn-icon`) | `--radius-pill` |
| Nav link | `--radius-pill` |
| Role badge selector | `--radius-pill` |
| Input text box | `--radius-md` |
| Filter select | `--radius-md` |
| Floating story card | `--radius-lg` |
| Carousel item card | `--radius-lg` |
| Program card grid | `--radius-lg` |
| Hero editorial card | `--radius-xl` |
| Discovery card | `--radius-xl` |
| Metrics grid | `--radius-xl` |
| CTA block | `--radius-xl` |
| Category badge di dalam card | `6px` (hardcoded, lebih kecil dari sm) |
| Floating thumb image | `10px` (hardcoded) |

> **Aturan:** Jangan terapkan `--radius-pill` ke card besar — terlihat seperti UI mainan. Card besar pakai `--radius-lg` atau `--radius-xl`.

---

## 7. Shadow System

```css
--shadow-subtle: 0 4px 18px rgba(25, 28, 29, 0.04)   /* Hero card, metrics grid — hampir tak terlihat */
--shadow-card:   0 10px 30px rgba(25, 28, 29, 0.06)  /* Card hover state */
--shadow-float:  0 20px 45px rgba(25, 28, 29, 0.12)  /* Modal, dropdown, elemen mengambang */
--shadow-dark:   0 15px 35px rgba(10, 20, 12, 0.35)  /* Elemen di atas dark background */
```

### Aturan Shadow

| Konteks | Shadow |
|---|---|
| Card resting state | `--shadow-subtle` atau border `1px solid --border-color` |
| Card hover state | `--shadow-card` |
| Floating card (hero) | `0 10px 28px rgba(25, 28, 29, 0.1)` |
| Modal / overlay | `--shadow-float` |
| Tombol primary | `0 2px 8px rgba(83, 111, 80, 0.28)` |
| Tombol primary hover | `0 4px 12px rgba(53, 75, 54, 0.35)` |

> **Hindari:** `box-shadow` besar di resting state card — membuat UI terasa berat. Shadow besar hanya untuk hover atau elemen mengambang.

---

## 8. Layout System

### 8.1 Container Widths

| Container | Max-width | Digunakan untuk |
|---|---|---|
| `.landing-hero` | `1380px` | Hero, search, showcase, metrics, CTA |
| `.landing-search-container` | `1380px` | Discovery card |
| `.showcase-strip-wrap` | `1380px` | Carousel section |
| `.landing-metrics-strip` | `1380px` | Metrics strip |
| `.landing-cta-container` | `1380px` | CTA block |
| `.container-editorial` | `1360px` | Explore, workspace, admin views |
| `.header-inner` | `1400px` | Header nav bar |
| `.context-breadcrumb-inner` | `1400px` | Breadcrumb bar |
| `.explore-big-search-box` | `720px` | Search box di explore page |
| `.cta-heading` | `720px` (max-width) | Teks heading CTA |
| `.cta-description` | `580px` (max-width) | Paragraf deskripsi CTA |

Semua container: `margin: 0 auto` + `padding: 0 1.5rem`.

### 8.2 Grid Patterns

| Grid | Columns | Gap | Digunakan |
|---|---|---|---|
| Hero editorial card | `1.15fr 1fr` | — | Split hero (kiri: copy, kanan: foto) |
| Metrics grid | `repeat(4, 1fr)` | `1.75rem` | 4 angka metrik dalam satu card |
| Program cards grid | `repeat(auto-fill, minmax(320px, 1fr))` | `2rem` | Grid kartu program di Explore |
| Filter grid | `repeat(auto-fit, minmax(180px, 1fr))` | `1rem` | Panel filter explore |
| Program meta list | `1fr 1fr` | `0.75rem` | 4 meta-info dalam card detail |

### 8.3 Carousel Layout

```css
.popular-cards-carousel {
  display: flex;
  gap: 1.25rem;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;       /* hide scrollbar Firefox */
}
/* -webkit-scrollbar: display none di Chrome/Safari */

.popular-item-card {
  flex: 0 0 320px;             /* fixed width, no grow/shrink */
  scroll-snap-align: start;
}
```

### 8.4 Responsive Breakpoints

| Breakpoint | Pixel | Behavior |
|---|---|---|
| Desktop default | > 1024px | Layout penuh, grid multi-kolom |
| Tablet | ≤ 1024px | Hero grid → single column stack, carousel tetap horizontal |
| Mobile | ≤ 768px | Font scale turun, padding dikurangi, grid 1 kolom |
| Small mobile | ≤ 480px | Padding minimal, hero vertikal, chip wrap |

---

## 9. Component Patterns

### 9.1 Site Header / Navigation Bar

```html
<header class="site-header" id="siteHeader">
  <div class="header-inner">
    <a class="brand-area">...</a>
    <nav class="main-nav-hub" id="mainNavHub">
      <!-- .nav-cluster > .nav-link -->
    </nav>
    <div class="nav-actions">
      <div class="role-badge-selector">...</div>
    </div>
  </div>
</header>
```

**CSS kunci:**
- `position: sticky; top: 0; z-index: 100`
- `background: rgba(241, 234, 226, 0.96); backdrop-filter: blur(12px)` — frosted glass subtle, bukan transparan penuh
- `border-bottom: 1px solid var(--border-color)`
- `.header-inner`: `max-width: 1400px; padding: 0.75rem 1.75rem`
- `.nav-link`: `font-size: 0.835rem; font-weight: 600; border-radius: var(--radius-pill)`
- `.nav-link.active`: `background: var(--color-deep-green); color: #FFFFFF`
- `.nav-cluster`: grouped nav links dalam satu pill container (`--bg-surface` bg)

**Brand logo:**
- `.brand-logo-icon`: `38×38px`, `background: var(--color-deep-green)`, `border-radius: --radius-pill`
- `.brand-text`: `font-size: 1.25rem; font-weight: 800; letter-spacing: -0.03em`
- Brand name: `Co-<strong>Care</strong>` — "Care" berwarna `--color-primary-green`

---

### 9.2 Breadcrumb Bar

```html
<div class="context-breadcrumb-bar">
  <div class="context-breadcrumb-inner">
    <div class="breadcrumb-trail">...</div>
    <span class="text-xs text-muted">...</span>
  </div>
</div>
```

- `background: var(--bg-surface); border-bottom: 1px solid var(--border-subtle)`
- `padding: 0.45rem 1.75rem; font-size: 0.78rem`
- **Disembunyikan di landing view** (`display: none` via JS saat `switchView('landing')`)
- Tampil hanya di view Explore, Workspace, Admin

---

### 9.3 Hero Editorial Card

```html
<section class="landing-hero">
  <div class="hero-editorial-card">
    <div class="hero-editorial-left">
      <div class="hero-editorial-content">
        <div class="hero-editorial-kicker">...</div>
        <h1 class="hero-main-heading">...<span class="highlight">...</span></h1>
        <p class="hero-lead-text">...</p>
        <div class="hero-btn-row">...</div>
      </div>
      <div class="hero-proof-row">...</div>
    </div>
    <div class="hero-editorial-right">
      <img class="hero-cover-image" ...>
      <div class="hero-floating-card">...</div>
    </div>
  </div>
</section>
```

**Properti kritis:**
- `.hero-editorial-card`: `grid-template-columns: 1.15fr 1fr; min-height: 560px; border-radius: var(--radius-xl)`
- `.hero-editorial-left`: `background: var(--bg-surface); padding: 4rem 3.5rem 3rem 4rem`
- `.hero-editorial-kicker`: `font-size: 0.78rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--color-deep-green)`
- `.hero-main-heading`: `font-size: clamp(2.3rem, 3.8vw, 3.5rem); font-weight: 700; line-height: 1.12; letter-spacing: -0.035em`
- `.highlight`: `color: var(--color-primary-green)`
- `.hero-lead-text`: `font-size: 1.05rem; line-height: 1.65; max-width: 48ch`
- `.hero-editorial-right`: `background: #242D28` (dark green, latar foto)
- `.hero-cover-image`: `object-fit: cover; width: 100%; height: 100%`; scale 1.02 on hover

**Anti-slop rules:**
- ❌ Tidak boleh ada decorative badge/pill DI ATAS heading (eyebrow badge yang mengambang)
- ❌ Tidak boleh glassmorphism di hero kiri — pakai solid `--bg-surface`
- ❌ Tidak boleh full-bleed hero tanpa container

---

### 9.4 Floating Story Card

```html
<div class="hero-floating-card">
  <div class="floating-thumb-row">
    <img class="floating-thumb-img" ...>
    <div class="floating-info">
      <span class="floating-stats-pill">...</span>
      <h4 class="floating-title">...</h4>
      <p class="floating-location">...</p>
    </div>
  </div>
  <p class="floating-desc">...</p>
  <button class="btn btn-primary btn-sm w-full">...</button>
</div>
```

**Properti kritis:**
- `position: absolute; bottom: 1.5rem; right: 1.5rem`
- `width: min(350px, calc(100% - 3rem))`
- `background: var(--color-white); border-radius: var(--radius-lg)`
- `box-shadow: 0 10px 28px rgba(25, 28, 29, 0.1)` — **solid white, bukan glassmorphism**
- `.floating-thumb-img`: `72×72px; border-radius: 10px`
- `.floating-stats-pill`: `font-size: 0.72rem; color: var(--color-primary-green); font-weight: 700`

**Anti-slop:** Kartu ini **solid putih**, tidak `backdrop-filter`. Tidak ada gradient atau transparansi.

---

### 9.5 Discovery / Search Card

```html
<section class="landing-search-container">
  <div class="landing-discovery-card">
    <div class="discovery-header">
      <h2 class="discovery-heading">...</h2>
      <p class="discovery-subheading">...</p>
    </div>
    <div class="editorial-search-bar">
      <svg class="line-icon search-icon">...</svg>
      <input class="editorial-search-input" ...>
      <button class="btn btn-primary btn-sm">Cari Program</button>
    </div>
    <div class="category-chips-wrap">
      <div class="category-chips-row">
        <button class="category-chip active">...</button>
        ...
      </div>
    </div>
  </div>
</section>
```

**Properti kritis:**
- `.landing-discovery-card`: `background: var(--color-white); border-radius: var(--radius-xl); padding: 2.25rem 2.5rem`
- `.editorial-search-bar`: `background: var(--bg-surface); border-radius: var(--radius-md)` — **bukan pill**
- Focus state: `border-color: var(--color-primary-green); background: #FFFFFF; box-shadow: 0 4px 16px rgba(83, 111, 80, 0.12)`
- `.discovery-heading`: `font-size: 1.35rem; font-weight: 700; letter-spacing: -0.02em`

---

### 9.6 Category Chips

```html
<button class="category-chip [active]">
  <svg class="line-icon">...</svg>
  Label
</button>
```

- Resting: `background: var(--bg-surface); border: 1px solid --border-color; color: var(--color-charcoal)`
- Hover: `background: var(--color-soft-green); color: var(--color-deep-green); border-color: var(--color-primary-green)`
- Active: `background: var(--color-deep-green); color: #FFFFFF; border-color: var(--color-deep-green)`
- Semua: `border-radius: var(--radius-pill); font-size: 0.8rem; font-weight: 600; padding: 0.45rem 1rem`
- Icon dalam chip: `.line-icon` `0.95×0.95rem`; warna ikon aktif: `stroke: #FFFFFF`

---

### 9.7 Section Editorial Header

```html
<div class="section-editorial-header">
  <div>
    <span class="editorial-section-tag">Kurasi Pilihan</span>
    <h2 class="section-editorial-title">Inisiatif Siap Didanai</h2>
    <p class="section-editorial-subtitle">...</p>
  </div>
  <button class="btn btn-secondary btn-sm">Lihat Semua ›</button>
</div>
```

- `.editorial-section-tag`: `font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-primary-green)`
- `.section-editorial-title`: `font-size: clamp(1.6rem, 2.4vw, 2.2rem); font-weight: 700; letter-spacing: -0.03em`
- Layout: `display: flex; justify-content: space-between; align-items: flex-end` (judul kiri, tombol kanan)

---

### 9.8 Carousel Item Card

```html
<div class="popular-item-card" onclick="...">
  <div class="popular-card-media">
    <img ...>
    <span class="popular-card-category">Lingkungan</span>
    <button class="popular-bookmark-btn">...</button>
  </div>
  <div class="popular-card-meta">
    <span class="popular-card-category">Kategori</span>
    <h3 class="popular-card-title">...</h3>
    <div class="popular-card-sub">
      <span>Yayasan X</span>
      <span class="meta-dot">·</span>
      <span>Jawa Tengah</span>
    </div>
    <div class="popular-card-footer">
      <div class="budget-col">
        <span class="budget-label">Target Dana</span>
        <span class="budget-val">Rp 150 jt</span>
      </div>
      <span class="match-score-badge">97% Match</span>
    </div>
  </div>
</div>
```

**Properti kritis:**
- `.popular-item-card`: `flex: 0 0 320px; border-radius: var(--radius-lg); background: var(--color-white)`
- `.popular-card-media`: `height: 200px` — rasio 320:200 = 8:5 (mendekati 16:10)
- `.popular-card-category` (di atas foto): `background: var(--color-soft-green); color: var(--color-deep-green); border-radius: 6px; font-size: 0.72rem; font-weight: 700`
- `.popular-card-title`: `font-size: 1rem; font-weight: 700; -webkit-line-clamp: 2; min-height: 2.7em`
- `.meta-dot`: `color: var(--border-color)` — pemisah subtitle
- `.budget-val`: `font-size: 0.88rem; font-weight: 700; color: var(--color-deep-green)`
- `.match-score-badge`: `background: var(--color-pale-green); border: 1px solid var(--color-soft-green); border-radius: var(--radius-pill)`
- Hover: `translateY(-4px)` + `border-color: var(--color-primary-green)`

---

### 9.9 Metrics Card

```html
<section class="landing-metrics-strip">
  <div class="metrics-grid">
    <div class="metric-item">
      <div class="metric-number">24</div>
      <div class="metric-label">Program Siap Berjalan</div>
      <div class="metric-sub">Inisiatif terkurasi dalam platform Co-Care</div>
    </div>
    <!-- × 4 -->
  </div>
</section>
```

**Properti kritis:**
- `.metrics-grid`: `background: var(--color-white); border-radius: var(--radius-xl); padding: 2.75rem 2.25rem; grid-template-columns: repeat(4, 1fr); gap: 1.75rem`
- `.metric-item`: `text-align: left; padding-left: 1.5rem; border-left: 2px solid var(--color-soft-green)`
- `.metric-number`: `font-size: clamp(2rem, 3vw, 2.5rem); font-weight: 800; letter-spacing: -0.04em; color: var(--color-deep-green); font-variant-numeric: tabular-nums`
- `.metric-label`: `font-size: 0.92rem; font-weight: 700`
- `.metric-sub`: `font-size: 0.78rem; color: var(--text-secondary); line-height: 1.45`

**Anti-slop:** Metrics card **tidak full-bleed** — dibungkus dalam container `max-width: 1380px` dengan padding samping. Tidak ada warna background berbeda pada section wrapper.

---

### 9.10 CTA Block

```html
<section class="landing-cta-container">
  <div class="landing-editorial-cta">
    <h2 class="cta-heading">...</h2>
    <p class="cta-description">...</p>
    <div class="cta-buttons-wrap">
      <button class="btn btn-primary cta-btn-main">...</button>
      <button class="btn btn-secondary cta-btn-sub">...</button>
    </div>
  </div>
</section>
```

**Properti kritis:**
- `.landing-editorial-cta`: `background: var(--color-deep-green); border-radius: var(--radius-xl); padding: 3.75rem 2.5rem; text-align: center`
- `.cta-heading`: `font-size: clamp(1.8rem, 3vw, 2.35rem); color: #FFFFFF; max-width: 720px; margin: 0 auto 1rem`
- `.cta-description`: `color: #D5E0D2; max-width: 580px; margin: 0 auto 2.25rem`
- `.cta-btn-main`: `border-radius: 12px; padding: 0.85rem 1.75rem` — **bukan pill**, lebih tegas
- `.cta-btn-sub`: `background: rgba(255,255,255,0.1); border: rgba(255,255,255,0.22)`

**Anti-slop:**
- ❌ Tidak ada decorative badge/pill di atas heading CTA
- ❌ Tidak ada "✦ Fitur A · Fitur B · Fitur C" di atas H2
- ❌ Tidak ada background pattern/grid/noise — solid `--color-deep-green` saja

---

### 9.11 Site Footer

```html
<footer class="site-footer">
  <div class="container-editorial flex justify-between items-center footer-inner">
    <div class="brand-area">...</div>
    <div class="footer-links">
      <a href="...">Beranda</a>
      ...
    </div>
  </div>
</footer>
```

**Properti kritis:**
- `.site-footer`: `background: var(--color-white); border-top: 1px solid var(--border-color); padding: 2.25rem 1.5rem`
- `.footer-inner`: `max-width: 1380px; margin: 0 auto; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 1.25rem`
- `.footer-links`: `font-size: 0.82rem; font-weight: 600; gap: 1.25rem`
- `.footer-links a`: `color: var(--color-deep-green)` — hover: `color: var(--color-primary-green); text-decoration: underline`
- `.footer-copy`: `font-size: 0.78rem; color: var(--text-secondary)`

---

### 9.12 Buttons

```css
/* Base */
.btn {
  display: inline-flex; align-items: center; gap: 0.5rem;
  padding: 0.65rem 1.4rem;
  border-radius: var(--radius-pill);
  font-size: 0.875rem; font-weight: 600; letter-spacing: -0.01em;
}

/* Variants */
.btn-primary   → bg: --color-primary-green; color: #FFF; shadow: 0 2px 8px rgba(83,111,80,0.28)
.btn-secondary → bg: --bg-surface; border: 1px solid --border-color; color: --color-charcoal
.btn-green     → alias .btn-primary (digunakan di beberapa tempat)
.btn-danger    → bg: #FEE2E2; color: #DC2626; border: 1px solid #FECACA

/* Size */
.btn-sm → padding: 0.4rem 0.9rem; font-size: 0.8rem

/* Special */
.btn-icon → 38×38px; border-radius: --radius-pill; border: 1px solid --border-color
```

**Anti-slop:**
- ❌ Jangan ganti border-radius tombol ke `--radius-md` atau square — tetap pill
- ❌ Jangan tambah gradient pada tombol primary
- ❌ Hover transform hanya `translateY(-1px)` — tidak lebih

---

### 9.13 Badges & Tags

```html
<span class="badge badge-green">Aktif</span>
<span class="badge badge-sand">Draft</span>
<span class="badge badge-dark">Ditutup</span>
<span class="badge badge-outline">SDG 13</span>
```

**CSS:**
- `.badge`: `padding: 0.25rem 0.65rem; border-radius: var(--radius-pill); font-size: 0.75rem; font-weight: 600`
- `.badge-green`: `background: --accent-green-soft; color: --accent-green`
- `.badge-sand`: `background: --bg-secondary; color: --text-primary`
- `.badge-dark`: `background: --bg-dark; color: --bg-primary`
- `.badge-outline`: `border: 1px solid --border-color; background: transparent; color: --text-secondary`
- `.badge-pbi`: Khusus PBI ticket — `background: #EFE8DC; color: #6C5B43; border-radius: 4px; font-family: monospace`

---

### 9.14 Form Inputs & Select

```html
<input type="text" class="editorial-search-input" ...>
<select class="filter-select" ...>
```

**Aturan:**
- Input search dalam card: `background: var(--bg-surface); border: 1px solid --border-color; border-radius: --radius-md`
- Explore search input: `background: --bg-surface; border: 1.5px solid --border-color; border-radius: --radius-pill`
- Filter select: `background: --bg-card; border-radius: --radius-md; padding: 0.55rem 0.85rem`
- Focus state: `border-color: --color-primary-green` + shadow `0 4px 16px rgba(83, 111, 80, 0.12)`
- Placeholder: `color: --color-muted-gray; font-weight: 400`

---

### 9.15 Modals

```html
<div class="modal-overlay" id="...">
  <div class="modal-panel">
    <div class="modal-header">...</div>
    <div class="modal-body">...</div>
  </div>
</div>
```

**CSS kunci:**
- `.modal-overlay`: `position: fixed; inset: 0; background: rgba(25,28,29,0.55); backdrop-filter: blur(4px); z-index: 1000`
- `.modal-panel`: `background: --bg-card; border-radius: --radius-xl; box-shadow: --shadow-float; max-width: 560px; margin: auto`
- Header: border-bottom `1px solid --border-subtle`
- Animasi: `fadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)`

---

## 10. Icon System

### 10.1 SVG Sprite

Semua ikon didefinisikan sebagai `<symbol>` di dalam `<svg class="icon-sprite">` di awal `<body>`. Hidden dari screen (`aria-hidden="true"`).

**Cara penggunaan:**
```html
<svg class="line-icon"><use href="#icon-leaf"></use></svg>
```

**Ukuran default `.line-icon`:**
```css
.line-icon {
  width: 1.1rem;
  height: 1.1rem;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
  fill: none;
  display: inline-block;
  vertical-align: middle;
  flex-shrink: 0;
}
```

### 10.2 Daftar Ikon Tersedia

| ID | Deskripsi | Digunakan di |
|---|---|---|
| `#icon-leaf` | Daun — brand logo | Header, footer |
| `#icon-sprout` | Tunas tumbuh | Hero kicker |
| `#icon-arrow` | Arrow kanan | Tombol CTA |
| `#icon-search` | Kaca pembesar | Search bar |
| `#icon-tree` | Pohon | Chip Lingkungan |
| `#icon-water` | Tetes air | Chip Air Bersih |
| `#icon-book` | Buku | Chip Pendidikan |
| `#icon-store` | Toko/bangunan | Chip UMKM |
| `#icon-sun` | Matahari | Chip Energi |
| `#icon-heart` | Hati | Chip Kesehatan |
| `#icon-bookmark` | Bookmark | Simpan program |
| `#icon-user` | Orang | Role selector |
| `#icon-check` | Centang | Verifikasi |
| `#icon-shield` | Perisai | Trust/verifikasi |
| `#icon-chevron` | Panah bawah | Dropdown |

### 10.3 Aturan Ikon

- Semua ikon di UI: gunakan SVG sprite dengan `<use href="...">` — jangan FontAwesome untuk ikon primer UI
- FontAwesome hanya boleh untuk ikon yang belum ada di sprite (e.g., `fa-chevron-right` di breadcrumb)
- Jangan scale ikon lebih dari `1.5rem` tanpa pertimbangan — ikon besar = visual noise
- `stroke-width: 1.7` — pertahankan nilai ini; jangan ubah ke 2+ (terlalu bold)

---

## 11. Aturan Anti-Slop Spesifik Co-Care

Daftar ini adalah yang **dilarang keras** di proyek ini:

### ❌ Dilarang: Dekorasi Palsu
- Badge/pill dekoratif di atas heading utama (`✦ Platform Terpercaya ·`)
- Dot status berwarna yang tidak memiliki makna fungsional
- Animated counter yang tidak terhubung data nyata (kecuali `countUp` dari API)
- "100% Verified" atau "Trusted by 500+ companies" tanpa konteks

### ❌ Dilarang: Visual Cliché
- Glassmorphism pada hero atau card utama — gunakan solid surface
- Gradient heroik pada background section (bukan foto)
- Full-bleed section dengan warna berbeda tanpa container
- Uniform `border-radius: 9999px` di semua elemen — card besar pakai radius-lg/xl
- Shadow besar di resting state card

### ❌ Dilarang: Copy AI Generik
- "Solusi Terdepan untuk Masa Depan Berkelanjutan"
- Emoji di dalam label, button, atau heading UI
- Kalimat dalam 3 kata besar: "CONNECT. COLLABORATE. IMPACT."
- "Bergabunglah Bersama Ribuan Profesional" tanpa data spesifik

### ❌ Dilarang: Interaksi Berlebihan
- Scroll-triggered animation / parallax
- Hover yang mengubah layout (jangan reflow)
- Transisi > 0.3s (kecuali image zoom yang 0.6–0.8s)
- Animasi loading berputar-putar tanpa progress info

### ✅ Yang Diperbolehkan
- `translateY(-1px)` atau `(-4px)` pada hover card/button
- `transform: scale(1.02)` pada hover foto hero
- `box-shadow` naik satu level saat hover
- `fadeIn` dengan `translateY(8px → 0)` saat view change
- `adminPulse` keyframe hanya untuk role admin state

---

## 12. Page Composition Rules (Rhythm 2)

Urutan section di landing page dan prinsip variasinya:

```
1. Header (sticky, 56px)
2. Breadcrumb bar (hidden di landing)
3. Hero Editorial Card     → full-width card, 2-col, min 560px
4. Discovery Card          → contained card, search + chips
5. Showcase / Carousel     → section tag + h2 + horizontal scroll
6. Metrics Strip           → 4-col card, angka besar
7. CTA Block               → dark green, center-aligned, rounded-xl
8. Footer                  → white, border-top, flex space-between
```

**Aturan Rhythm:**
- Tidak boleh ada dua section berturut-turut dengan warna background sama yang terasa flat
- Hero: `--bg-surface` kiri + foto gelap kanan — kontras kuat
- Carousel: `--bg-primary` (krem) bawah — nafas sebelum metrics
- Metrics: white card di atas krem — subtle lift
- CTA: `--bg-dark` — patahan kuat sebelum footer putih
- Footer: kembali ke white — penutup bersih

---

## 13. Copy & Tone

| Aspek | Aturan |
|---|---|
| **Bahasa** | Bahasa Indonesia — sopan tapi tidak kaku, langsung ke inti |
| **Persona** | Platform profesional, bukan startup anak muda |
| **Heading** | Kalimat aktif, max 10 kata. "Program baik, dampak yang terasa." |
| **Sub-copy** | 1–2 kalimat. Spesifik. Jangan "berbagai macam kebutuhan Anda" |
| **Label tombol** | Verb + objek. "Jelajahi Program", "Pelajari Rincian", "Mulai Berkolaborasi" |
| **Placeholder** | Contoh nyata: "mangrove, air bersih, beasiswa coding, UMKM…" |
| **Metrik** | Harus ada satuan: "Rp 150 jt", "15.000 mangrove", "Demak, Jawa Tengah" |
| **Emoji** | ❌ Tidak pernah di UI — hanya boleh di Slack/komunikasi internal |
| **Singkatan** | CSR, ESG, SDGs — boleh tanpa penjelasan (audiens paham) |

---

## 14. Referensi File

| File | Isi |
|---|---|
| [`public/styles.css`](public/styles.css) | Seluruh CSS — design tokens di `:root` (baris 7–68), komponen dimulai baris ~164 |
| [`public/co-care-static.html`](public/co-care-static.html) | HTML markup semua view (landing, explore, mitra, workspace, admin) |
| [`public/app.js`](public/app.js) | JS render carousel, program cards, nav, role switcher |
| [`index.html`](index.html) | Copy dari `co-care-static.html` (sync manual) |
| [`server.js`](server.js) | Express + Next.js custom server, port 3000 |

---

*Design system ini diekstrak dari codebase aktual pada 2026-10-30. Update file ini setiap kali ada token atau komponen baru yang ditambahkan.*

