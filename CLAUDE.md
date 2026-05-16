# Akademi CRM — Claude Notebook

> **Bu dosya, Claude (ben) için projenin yaşayan durum özetidir.** Her faz sonunda güncellenir. Yeni session'lar bu dosyayı okuyarak hızla bağlam alır — tüm codebase'i yeniden taramaya gerek yoktur.

## Proje Özeti

Bir dershane için 300K-350K telefon numarası ve ilişkili öğrenci/aktivite verisini yönetecek, RBAC tabanlı bir CRM. **Şu an: frontend prototip** — React + TypeScript + mock data ile çalışıyor, sonradan **kod değişikliği olmadan** NestJS+PostgreSQL backend'e bağlanabilecek mimari.

## Referans Dokümanlar

- **Spec:** `docs/superpowers/specs/2026-05-16-akademi-crm-design.md` — tüm tasarım kararları, veri modeli, RBAC matrisi, business logic
- **Implementation Plan:** `C:\Users\Pc\.claude\plans\happy-pondering-flask.md` — 9 fazlık adım adım plan
- **Orijinal şartname:** `C:\Users\Pc\Desktop\akademi_crm.txt`

## Faz Durumu

| Faz | Kapsam | Durum |
|-----|--------|-------|
| 0 | İskele (Vite + React + TS + Tailwind + shadcn/ui) | ✅ tamamlandı |
| 1 | Domain tipleri + Mock API katmanı | ✅ tamamlandı |
| 2 | Auth + Routing + Layout | ✅ tamamlandı |
| 3 | Students & Contacts CRUD + DataTable | ✅ tamamlandı |
| 4 | Call Logs + Activity Timeline + Threshold Alert | ✅ tamamlandı |
| 5 | Blacklist sayfası (admin) | ✅ tamamlandı |
| 6 | Dashboard (role-aware) | ✅ tamamlandı |
| 7 | Admin paneli (Config + Audit + Users) | ✅ tamamlandı |
| 8 | CSV Import/Export | ✅ tamamlandı |
| 9 | Test + Polish | ✅ tamamlandı |

**🎉 Tüm fazlar tamam. Prototip demoya hazır. README.md kullanıcı-bakan dokümandır.**

### 2026-05-16 — Renk Paleti Özelleştirme

**Yeni domain + lib:**
- `domain/appearance.ts` — `PaletteKey` (13 ton), `BADGE_PALETTE` (hex + label), `BadgeColorMap` (roles + actions), `DEFAULT_BADGE_COLORS`
- `lib/badgeColors.ts` — `paletteStyle(key)` ve `paletteDotStyle(key)` — inline style üretir (Tailwind dinamik class limitini bypass eder)

**Yeni API endpoint:**
- `ApiClient.appearance.get()` ve `update(patch: DeepPartial<BadgeColorMap>)`
- mockClient: `db.appearance` field'ında saklanır; eksikse default'la merge edilir
- Permission: `config.write` (admin only). Her güncelleme audit log'a `config_change` olarak düşer (entityId='appearance')
- Storage v2 → **v3** bump'landı (yeni alan için)

**Hook'lar:**
- `useAppearance()` — geçerli paleti döner (default'a fallback)
- `useRolePalette(role)`, `useActionPalette(action)` — tek bir badge için kısayol
- `useUpdateAppearance()` — mutation + cache update

**Component'ler:**
- `RoleBadge` — appearance'tan rol rengini canlı okur, inline style'la renkli badge
- `AuditActionBadge` — aynı pattern, 10 aksiyon için
- `PaletteSwatchPicker` — 13 ton yuvarlak swatch + seçili olanın check ikonu

**Entegrasyon:**
- `features/admin/AppearanceSection.tsx` — yeni "Renk Paleti" card, ConfigPage'in altında
  - Roller bölümü: 3 swatch picker (Admin / Öğretmen / Sales)
  - Denetim Aksiyonları bölümü: 10 swatch picker
  - "Varsayılana sıfırla" butonu
- `UsersPage` rol kolonu: `Badge variant={...}` → `RoleBadge` (canlı renk)
- `AuditLogPage` aksiyon kolonu: `<AuditActionBadge>` (canlı renk)
- `AuditDetailDialog` header: aksiyon badge'i canlı renk

**Doğrulama:**
- 73 test ✅ (unchanged)
- `tsc -b` temiz, `vite build` 5.81s

**Önemli kararlar:**
- **Hazır palette (13 ton) > free hex picker** — daha tutarlı görünüm, daha kolay UX, daha az invalid input
- **Inline style + hex** — Tailwind `bg-purple-500` gibi sınıflar runtime'da çalışmaz (purge eder); hex inline style güvenli
- **DeepPartial patch** — `{ roles: { admin: 'rose' } }` gibi sadece değişen alanı gönder, backend merge eder
- **Default fallback her zaman aktif** — DB'de eksik anahtar varsa default kullanılır (forward-compatible: ileride yeni rol/aksiyon eklenirse eski db patlamaz)
- **Renk değişikliği = audit event** — denetim trail'inde "renk paletini X tarafından değiştirildi" görünür

## Tech Stack (sabitlenmiş)

- **Build:** Vite 6 + React 18 + TypeScript strict
- **Routing:** react-router-dom v7
- **State:** Zustand (UI/auth) + TanStack Query (server state)
- **UI:** shadcn/ui + Tailwind (token'lar globals.css'te; `warning` + `success` custom)
- **Table:** TanStack Table + TanStack Virtual
- **Forms:** React Hook Form + Zod
- **Charts:** Recharts
- **Date:** date-fns
- **Mock data:** @faker-js/faker
- **CSV:** papaparse
- **Test:** Vitest + RTL (ayrı `vitest.config.ts` — Vite 6 ile type çakışması nedeniyle)

## Klasör Yapısı (her şey `src/` altında)

```
src/
├── domain/         # Saf TS tipler — backend DTO'larıyla 1:1 eşleşecek
├── api/
│   ├── client.ts   # ApiClient interface (kontrat)
│   ├── errors.ts   # ApiError ve özelleşmiş hatalar
│   ├── mock/       # Mock impl (in-memory + localStorage persist)
│   └── http/       # (boş, Faz N+1'de NestJS bağlantısı için)
├── features/       # Domain bazlı: auth, students, contacts, call-logs, blacklist, dashboard, csv, audit, admin
├── components/
│   ├── ui/         # shadcn generated
│   └── ...         # DataTable, PhoneInput, RoleGuard, AlertBadge, ...
├── lib/            # phone, scheduling, rbac, csv, cn, delay
├── hooks/          # useAuth, usePermission, useStudents, ...
├── routes/         # Router + ProtectedRoute
├── store/          # Zustand store(lar)ı
├── styles/globals.css
├── test/setup.ts
├── App.tsx
└── main.tsx
```

## Kritik Mimari Kararlar

1. **Mock-first API soyutlaması.** Tüm UI `apiClient` interface üzerinden konuşur. `VITE_API_MODE=http` ile gerçek backend'e geçilir, **bileşenler değişmez**. Mock client RBAC scope'u da uygular.
2. **Repository pattern mock içinde.** `mockClient.ts` her metodu repo'lara delegate eder — backend NestJS service'leriyle aynı sınırlar.
3. **Domain tipleri saf.** Hiçbir framework import'u yok — backend Prisma/DTO'larına direkt taşınacak.
4. **Telefon normalizasyonu zorunlu.** Tüm `phoneNormalized` alanları `lib/phone.ts` üzerinden geçer (905XXXXXXXXX formatı). Duplicate ve blacklist lookup bunun üzerinden.
5. **Dinamik next_call_date snapshot.** CallLog kaydedildiğinde o anki config ile hesaplanır ve `nextCallDate` snapshot olarak saklanır. Sonradan config değişirse eski log'lar etkilenmez (sadece yeni log'lar).
6. **RBAC 4 katmanlı:** route, component, action (usePermission), data (API client filter). Aynı `lib/rbac.ts` her katmanda kullanılır.
7. **localStorage persist + versioned key.** Mock data `AKADEMI_CRM_DB_v1` ile saklanır. Şema değişirse version bump → eski data discard.
8. **Realistic latency.** Mock client her çağrıda 50-200ms gecikme — gerçek backend hissi.

## Mock Kullanıcılar (Faz 2'de kullanılacak)

| Email | Password | Rol |
|-------|----------|-----|
| `admin@akademi.dev` | `admin` | Admin |
| `teacher@akademi.dev` | `teacher` | Teacher |
| `sales@akademi.dev` | `sales` | Sales |

## Açık Kararlar (Implementasyon sırasında doldurulacak)

- Mock seed boyutu: 8000 student / 20000 contact / 50000 call log (Faz 1'de localStorage limitini ölç; gerekirse idb-keyval'a geç)
- CSV import: zorunlu kolonlar `fullName`, `phone`, `relation`; geri kalan opsiyonel
- Tag yönetimi: free-form (admin-managed taxonomi'ye sonra geçilir)

## Bilinen Riskler

- **localStorage 5-10MB limiti** — Faz 1'de seed boyutu profile edilecek
- **Web Worker syntax (Faz 8)** — Vite native: `new Worker(new URL('./...', import.meta.url))`
- **TanStack Virtual + Table v2 (Faz 3)** — latest stable, küçük breaking changes olabilir

## Build / Test Komutları

```bash
npm run dev        # localhost:5173
npm run build      # tsc + vite build
npm run test       # vitest watch
npm run test:run   # vitest run (CI mode)
npm run lint
npm run format
```

## Yapılan Faz Özetleri

### Faz 0 — İskele (2026-05-16, tamamlandı)
- Manuel olarak Vite + React + TS kuruldu (create-vite yerine — daha kontrollü)
- shadcn/ui hazır, `components.json` configured, token'lar globals.css'te
- 503 npm paketi yüklü
- `tsc -b` ✅ temiz, `vite build` ✅ 1.87s / 27 modules / 144 KB JS
- **Karar:** vitest config ayrı dosyaya alındı (Vitest 2.x kendi nested Vite kopyası type çakışması yaratıyordu)

### Faz 1 — Domain + Mock API (2026-05-16, tamamlandı)
**Yazılanlar:**
- `src/domain/` — 10 dosya: common, user, student, contact, call-log, blacklist, config, audit-log, dashboard, csv + barrel
- `src/lib/` — phone, scheduling, rbac, delay, cn
- `src/api/` — errors (BlacklistedError, ForbiddenError, ValidationError, NotFoundError, DuplicatePhoneError…), client interface
- `src/api/mock/storage.ts` — localStorage versioned (`AKADEMI_CRM_DB_v1`)
- `src/api/mock/seed.ts` — faker (tr locale, seed=20260516) ile **5000 student**, ~2-3 contact each, ~0-4 call_log each, 60 blacklist, 5 user
- `src/api/mock/repos/` — userRepo, studentRepo (scope-aware), contactRepo (blacklist+duplicate guard), callLogRepo (next_call_date side effect), blacklistRepo, configRepo, auditRepo + helpers (paginate)
- `src/api/mock/mockClient.ts` — full ApiClient impl, audit log her mutasyonda
- `src/api/index.ts` — env switch (mock|http)
- `src/App.tsx` — **GEÇİCİ** smoke test UI (Faz 2'de tamamen silinecek)

**Test sonucu:**
- 4 test dosyası, **49 test geçti** (`lib/phone`, `lib/scheduling`, `lib/rbac`, `api/mock/mockClient.integration`)
- Integration test'ler: RBAC scope, blacklist guard, dynamic next_call_date, config snapshot, audit log — hepsi green
- `vite build` ✅ 4.94s / 664 KB (faker büyük; Faz 2'de lazy routing ile bölünecek)

**Önemli kararlar:**
- **Seed boyutu 5000 student** (plan'da 8000 yazıyordu — localStorage limit'i için pragmatik düşürüldü)
- **Faker seed sabit (20260516)** — tekrarlanabilir mock data
- **Tüm tarih saklama UTC ISO string** (`new Date().toISOString()`)
- **Telefon `phoneRaw` + `phoneNormalized` ayrı saklanır** — UI raw'ı gösterir, lookup'lar normalized'ı kullanır
- **CallLog'da `nextCallDate` snapshot** — config değişimi eski log'ları etkilemez
- **Audit log her mutasyonda otomatik** — mockClient seviyesinde wrap (NestJS interceptor'a denk)
- **Mock client RBAC scope filter** — studentRepo `applyScope()` ile sales→assignedSalesId, teacher→assignedTeacherId

**Bilinen sorunlar:**
- jsdom test ortamında `localStorage` küçük, "quota exceeded" warning'i çıkıyor — sadece test ortamı sorunu, browser'da etki yok
- Gerçek browser'da 5000 student'ın localStorage'a sığmaması ihtimali — Faz 2/3'te ölçüm yapılacak, gerekirse `idb-keyval`'a geçilecek

**Dev helpers (browser console):**
- `window.__apiClient` — geçerli ApiClient instance
- `window.__mockDb()` — DB snapshot oku
- `window.__resetMockDb()` — seed'i sıfırla (refresh gerekir)

### Faz 2 — Auth + Routing + Layout (2026-05-16, tamamlandı)
**Eklenen UI primitives (shadcn manuel):**
- `components/ui/`: button (cva variants), input, label, card, avatar, separator, dropdown-menu
- Radix bağımlılıkları: react-slot, react-label, react-avatar, react-separator, react-dropdown-menu
- `sonner` toast

**Auth katmanı:**
- `src/store/authStore.ts` — Zustand + persist middleware, key: `akademi_crm_auth_v1`, sadece `user` ve `token` persist
- `src/api/clientInstance.ts` — singleton `apiClient`, `useAuthStore.getState().user` getter ile her zaman güncel
- `src/hooks/useAuth.ts`, `src/hooks/usePermission.ts`, `src/hooks/useRole`
- `src/components/RoleGuard.tsx` — hook kurallarına uygun (koşulsuz subscribe, içeride filtre)
- `src/features/auth/LoginPage.tsx` — RHF + Zod, 3 hızlı giriş butonu, toast feedback
- `src/routes/ProtectedRoute.tsx` — `<Outlet />` pattern, role + permission destekli, `state.from` ile redirect

**App shell:**
- `src/routes/navigation.ts` — NAV_ITEMS (her item kendi rol gereksinimini taşır)
- `src/components/Sidebar.tsx` — role'e göre menüyü filtreler, NavLink active state
- `src/components/Topbar.tsx` — avatar + dropdown (profil placeholder + logout)
- `src/components/Layout.tsx` — sidebar + topbar + `<Outlet />`
- `src/routes/index.tsx` — `createBrowserRouter`, lazy + nested ProtectedRoute (genel auth → permission/role spesifik scope)
- Placeholder sayfalar: Dashboard, Students, Blacklist, CSV, Users, Config, Audit (her biri faza işaret ediyor)
- `/forbidden`, `/_*` 404, `/login` public

**Provider'lar (`App.tsx`):**
- TanStack Query (`staleTime: 30s, gcTime: 5m, refetchOnWindowFocus: false`)
- ReactQueryDevtools
- Toaster (sonner, top-right, richColors)

**Doğrulama:**
- 49 test ✅ (Faz 1'den geriye uyumlu)
- `tsc -b` temiz, `vite build` 3.74s
- Code-split: LoginPage/Forbidden/NotFound/Dashboard ayrı chunk'lar
- Ana bundle 961 KB (faker.js dahil — Faz 3+'ta mock module lazy split edilebilir)

**Önemli kararlar:**
- `apiClient` singleton — store getter ile bağlı (re-render gerekmez, her zaman fresh)
- LoginPage refresh sonrası redirect: `state.from` korunur
- Tüm rota guard'ları nested ProtectedRoute ile çözüldü (DRY)
- Lucide ikonlar tutarlı: LayoutDashboard, Users, Ban, History, Settings, FileSpreadsheet, UserCog

### Faz 3 — Students & Contacts CRUD (2026-05-16, tamamlandı)
**RBAC düzeltmesi (önce):**
- Kullanıcı talebi: kara liste sayfası **sadece admin** görsün; Sales/Teacher kendi atananları üzerinden ekleyebilsin ama listeleyemesin/çıkartamasın
- `lib/rbac.ts`: `blacklist.view` Teacher/Sales'ten kaldırıldı (admin tek)
- `routes/navigation.ts`: "Kara Liste" menüsü `roles: ['admin']`
- `routes/index.tsx`: `/blacklist` ProtectedRoute admin altına taşındı
- Spec section 6.1 güncellendi: "Blacklist list (sayfa)" satırı eklendi (admin only), "Blacklist remove / edit" admin only
- Integration test eklendi: sales `blacklist.list` reddediliyor, `blacklist.remove` reddediliyor

**UI primitives (devamı):**
- `components/ui/`: dialog, select, textarea, badge (warning/success variants dahil), table, checkbox
- Radix bağımlılıkları: react-dialog, react-select, react-checkbox

**Ortak component'ler:**
- `components/AlertBadge.tsx` — overdue/soon/ok/none → renkli ikon + label
- `components/PhoneInput.tsx` — `formatPhone` ile blur'da otomatik biçimlendirme, `tryNormalizePhone` ile sessiz geçer
- `components/DataTable/DataTable.tsx` — TanStack Table, server-side pagination, sıralama, loading skeleton, empty state, page size selector
- `components/DataTable/useTableParams.ts` — URL ↔ ListParams iki yönlü senk (paylaşılabilir filtre)
- `hooks/useDebounce.ts`, `hooks/useStudents.ts`, `hooks/useContacts.ts`, `hooks/useUsers.ts`, `hooks/useConfig.ts`, `hooks/useStudentContactsBatch.ts`
- `lib/date.ts` — TR locale ile formatDate / formatDateTime / formatRelative

**Students feature:**
- `features/students/StudentListPage.tsx` — DataTable + filter bar + role-aware "Yeni Öğrenci"
- `features/students/StudentFilters.tsx` — debounced search + grade/source/assignedSales filtre
- `features/students/studentColumns.tsx` — buildStudentColumns factory (`showAssignment` toggle)
- `features/students/StudentFormDialog.tsx` — create/edit, RHF+Zod
- `features/students/AssignmentDialog.tsx` — admin: sales/teacher atama
- `features/students/StudentDetailPage.tsx` — bilgi paneli + ContactsList + AssignmentDialog + AktiviteTimeline placeholder (Faz 4)

**Contacts feature:**
- `features/contacts/ContactFormDialog.tsx` — RHF+Zod, PhoneInput entegre, `BlacklistedError` ve `DuplicatePhoneError` mapping (toast + field error)
- `features/contacts/MoveToBlacklistDialog.tsx` — sebep zorunlu (min 3 char), preset reasonlar
- `features/contacts/ContactsList.tsx` — aktif + pasif (kara listeye alınmış) ayrı bölümler

**Routing güncellemesi:**
- `/students` ve `/students/:id` lazy + `<Suspense>` ile bağlandı

**Doğrulama:**
- 51 test ✅ (Faz 2'ye göre +2)
- `tsc -b` temiz, `vite build` 3.90s
- Code-split: StudentListPage 62KB, StudentDetailPage 23KB, StudentFormDialog 88KB
- Ana bundle 964KB (faker dahil — Faz 9'da `mockClient` lazy chunk'a alınabilir)

**Önemli kararlar:**
- **Server-side pagination, virtual scrolling yok şimdilik.** 50'lik sayfada virtual gerekmiyor. Faz 9'da gerekirse TanStack Virtual eklenir
- **DataTable saf prop alır.** URL state sync parent'ta (`useTableParams`). Bu DataTable'ı reusable yapıyor
- **`useStudentContactsBatch`** — list sayfasında her satır için birincil telefon + nextCallDate göstermek için parallel `listByStudent` çağrıları. Backend'de tek RPC olur, mock'ta basit
- **`SelectItem` boş string almıyor** (Radix kuralı) — "Hiçbiri" için sentinel string (`__none__`, `__any__`, `__unassigned__`) kullanıldı, dışarı dönerken `undefined`'a map edildi
- **Sıralama:** sadece `fullName`, `grade`, `createdAt` enabled — `nextCallDate` ve `lastActionDate` kontak seviyesinde olduğu için student list'te sıralama mock'ta complex (Faz 4'te eklenebilir)

### Faz 3 Eklemeleri (2026-05-16) — UX iyileştirme + Call Log UI

**Görünmeyen text fix:**
- `--warning-foreground` light mode'da `48 96% 89%` (neredeyse beyaz) → açık sarı arka planda okunmuyordu
- `26 90% 22%` (koyu kahverengi) yapıldı. Dark mode'da açık kaldı (zaten doğruydu)
- `--success-foreground` aynı şekilde düzeltildi (light: `142 80% 16%`)

**"Sıradaki Arama" kolonu UX'i:**
- Header "Sonraki Arama" → "Sıradaki Arama" (daha doğal)
- Layout ters çevrildi: önce renkli durum badge'i (önemli), sonra muted tarih (detay)
- Badge text'i artık spesifik: "5 gün gecikti" / "3 gün sonra" / "bugün" / "uygun"

**Call Log UI (Faz 4'ten öne çekildi):**
- `hooks/useCallLogs.ts` — `useCallLogsByContact`, `useCreateCallLog` (invalidate: contacts/student/batch)
- `components/CallStatusBadge.tsx` — 5 statü için renkli badge + ikon
- `features/call-logs/CallLogFormDialog.tsx` — "Aradım" modal:
  - Status select + Not (talked için min 3 char zorunlu)
  - "Sıradaki arama tarihi" preview (config + status ile hesaplanır)
  - Submit → mockClient `lastActionDate` + `currentStatus` + `nextCallDate` snapshot'ı atomik günceller
- `features/call-logs/CallLogHistoryDialog.tsx` — bir kontağın tüm aramaları kronolojik
- `ContactsList.tsx` yenilendi: Her kontak için "Son durum" badge + son aktivite + sıradaki arama + alert badge — grid layout, actions: **Aradım**, Geçmiş, Düzenle, Kara liste
- `StudentListPage` + `studentColumns`: Yeni "Son Durum" kolonu (birincil kontağın `currentStatus`)

**Önemli kararlar:**
- **"Görüşüldü" için not zorunlu** (min 3 char) — denetim ve kalite için
- **Spec'teki 5 statü yeterli:** "küfür etti", "agresif" vs. → `talked`/`unreachable` + serbest nota yazılır
- `dialog` state union type ile yönetiliyor (5 dialog için 1 state)

### Faz 4 Tamamlandı (2026-05-16) — Activity Timeline

**Yeni domain tipi:**
- `domain/timeline.ts` — `TimelineEntry` discriminated union (5 kind: `call`, `student_update`, `assignment`, `contact_create`, `contact_blacklisted`)
- `domain/index.ts` re-export

**API endpoint:**
- `ApiClient.students.timeline(id): Promise<TimelineEntry[]>`
- `mockClient` impl — bir öğrenciye ait call_logs ve ilgili audit_logs'ları map'leyip kronolojik (desc) birleşik liste döner. RBAC scope `getStudent` üzerinden korunur (yetkisizse `NotFoundError`)

**Hook:**
- `useStudentTimeline(id)` — TanStack Query
- `useCreateCallLog` artık `studentKeys.timeline(studentId)` da invalidate ediyor → arama kaydedildikten sonra timeline anında güncellenir

**UI:**
- `features/students/ActivityTimeline.tsx` — vertical timeline (sol border + ikon rozet) + kind-based renderer
  - **call**: PhoneCall ikonu + CallStatusBadge + not + "sıradaki arama"
  - **student_update**: Pencil ikonu + alan diff özeti (Ad Soyad/Sınıf/Okul/Notlar/Kaynak/Etiketler)
  - **assignment**: UserCog ikonu + "atama güncellendi"
  - **contact_create**: UserPlus ikonu + kontak adı + ilişki + formatlı telefon
  - **contact_blacklisted**: Ban ikonu (kırmızı) + sebep + telefon
- `StudentDetailPage` sağ panel: placeholder yerine `<ActivityTimeline studentId={...} />`

**Doğrulama:**
- 51 test ✅
- `tsc -b` temiz, `vite build` 3.85s
- StudentDetailPage chunk: 35KB (+6KB timeline)

**Önemli kararlar:**
- **Tek endpoint, tek query** — `timeline(id)` audit + call_logs merge'ünü backend'de yapar (mock'ta da). Frontend bunu hiç yapmamalı (RBAC + performans riskli)
- **Discriminated union, generic değil** — her kind'ın payload'u farklı; UI switch ile renderlar, sıkışmaz
- **Diff sadeleştirildi** — student_update'te before/after JSON yerine 6 known field için Türkçe label + "eski → yeni" özet
- **Aktivite log'a yazılan tüm mutasyonlar timeline'a düşer** — login/logout hariç. CSV import gibi batch işlemler ileride eklenecek (Faz 8)

### Faz 5 Tamamlandı (2026-05-16) — Blacklist Sayfası (admin)

**Repo güncellemesi:**
- `blacklistRepo.listBlacklist` — `filterFn` ile `addedBy`, `dateFrom`, `dateTo` filtreleri (search zaten vardı)

**Hook:**
- `hooks/useBlacklist.ts` — `useBlacklist(params)` + `useRemoveBlacklist()` (blacklist tüm key'leri invalidate)

**UI:**
- `features/blacklist/BlacklistPage.tsx` — DataTable (telefon/öğrenci/sebep/ekleyen/tarih + Detay/Çıkar aksiyonu) + filter bar
- `features/blacklist/BlacklistFilters.tsx` — debounced search + ekleyen select + tarih aralığı (endOfDay clamp)
- `features/blacklist/BlacklistDetailDialog.tsx` — tüm alanlar + relative+absolute tarih
- `features/blacklist/RemoveBlacklistDialog.tsx` — destructive confirm, mevcut sebep önizleme, "tekrar eklenebilir hale gelir" uyarısı

**Routing:**
- `/blacklist` artık gerçek sayfa (lazy + admin-only ProtectedRoute) — placeholder silindi

**Doğrulama:**
- 51 test ✅
- `tsc -b` temiz, `vite build` 3.95s
- **Code-split iyileşti:** shared `dialog` chunk 81KB, `useDebounce`+Select 56KB; sayfa chunk'ları küçüldü (BlacklistPage 8.94KB, StudentListPage 6.74KB)

**Önemli kararlar:**
- **`dateTo` clamp** — kullanıcı `2026-05-16` seçtiğinde 23:59:59.999'a ayarlanır ki o gün eklenen kayıtlar dahil olsun
- **Row click + Detay butonu** aynı dialog'u açar; "Çıkar" butonu `e.stopPropagation()` ile row click'ten ayrılır
- **`RemoveBlacklistDialog` ek sebep gerektirmiyor** — silme `blacklist_remove` audit log'una otomatik düşüyor. İstenirse "neden silindi" alanı eklenebilir
- **RBAC zaten yerleşik** — `blacklist.list`/`remove` permission admin-only (Faz 3'te düzeltilmişti)

### Faz 6 Tamamlandı (2026-05-16) — Dashboard (role-aware)

**Hook:**
- `hooks/useDashboard.ts` — `useDashboardSummary()` (staleTime 60s)

**Components:**
- `components/StatCard.tsx` — cva variants (default/warning/destructive/success/muted), loading skeleton, icon + value + description
- `features/dashboard/charts.tsx` — Recharts wrapper'ları:
  - `Last7DaysChart` — LineChart, TR date format
  - `StatusDistributionChart` — PieChart + Legend, empty state
  - `AgentLeaderboardChart` — horizontal BarChart, admin only

**Pages:**
- `AdminDashboard` — 4 stat kartı + Last7Days + StatusPie + Leaderboard + ek metrikler (newStudentsThisWeek, callsTodayByUser)
- `MyDashboard` — sales/teacher: bugün/gecikmiş/yaklaşan/bugün-aradıkların + Last7Days + StatusPie + "Öğrencilerim" linki
- `DashboardPage` — role switch wrapper
- `DashboardPlaceholder.tsx` silindi

**Routing:**
- `/` artık gerçek dashboard (lazy)

**Doğrulama:**
- 51 test ✅
- `tsc -b` temiz, `vite build` 5.40s
- DashboardPage chunk: 430KB (recharts dahil — lazy, sadece dashboard'a girilince yüklenir)

**Önemli kararlar:**
- **Tek summary endpoint** — mockClient `dashboard.summary()` zaten role-aware scope yapıyor (Faz 1'de yazılmıştı). UI sadece role'e göre hangi bölümleri göstereceğini seçiyor
- **Recharts renkleri sabit hex** — Tailwind CSS var'ları dinamik okunamadığı için literal kullanıldı; `STATUS_COLOR` map call status'larla eşleşiyor
- **İki dashboard, ortak chartlar** — kod tekrarı yok, fark sadece hangi widget'lar gösteriliyor

### Faz 7 Tamamlandı (2026-05-16) — Admin Paneli (Config + Audit + Users)

**Config (`/admin/config`):**
- `hooks/useConfigMutation.ts` — `useUpdateConfig({key, value})`, query invalidate
- `features/admin/ConfigPage.tsx` — 6 anahtar için ayrı card:
  - Açıklayıcı `KEY_HINTS` her config için ne işe yaradığını anlatıyor
  - Inline input + birim ("gün"/"ay") + Kaydet + "Geri al" (dirty state) + RotateCcw (varsayılana sıfırla)
  - Son güncelleme: relative tarih + güncelleyen kullanıcı
  - Validasyon: pozitif tam sayı
  - Her kayıt audit log'a `config_change` olarak düşer

**Users (`/admin/users`):**
- `hooks/useUserMutations.ts` — `useCreateUser`, `useUpdateUser`
- `features/admin/UserFormDialog.tsx` — iki mod: create (email/name/role/password) ve edit (name/role)
- `features/admin/UsersPage.tsx`:
  - Standalone Table (DataTable yerine — sade liste, pagination gerekmiyor)
  - Ad/email/rol badge/durum badge/oluşturuldu + Düzenle/Pasifleştir-Aktifleştir butonları
  - **Kendi hesabını pasifleştirememe guard'ı** — "siz" rozeti, toggle disabled
  - Email değiştirme yok (login key)

**Audit (`/admin/audit`):**
- `hooks/useAudit.ts` — `useAuditLogs(params)`
- `features/admin/AuditFilters.tsx` — search + kullanıcı + action (10 tür) + entity (7 tür) + tarih aralığı
- `features/admin/AuditDetailDialog.tsx` — before/after JSON yan yana iki pane
- `features/admin/AuditLogPage.tsx` — DataTable: tarih/kullanıcı/aksiyon/entity (ID truncate'li) + satır click → detail
- mockClient `audit.list`'in `filterFn` zaten userId/action/entityType/dateFrom/dateTo destekliyordu (Faz 1)

**Routing:**
- `/admin/config`, `/admin/users`, `/admin/audit` lazy + admin-only — placeholder'lar silindi

**Doğrulama:**
- 51 test ✅
- `tsc -b` temiz, `vite build` 5.16s
- Code-split: AuditLogPage 7.03KB, UsersPage 7.70KB, ConfigPage küçük chunk; tüm sayfalar shared `dialog`/`Select` chunk'larını paylaşıyor

**Önemli kararlar:**
- **Her config item ayrı card + ayrı Kaydet** — UX kolaylığı, ayrıca her change ayrı audit entry üretiyor (denetim trail temiz)
- **UsersPage'de DataTable yerine sade Table** — kullanıcı sayısı az olacak, pagination/sıralama gereksiz
- **Audit Detail iki pane** — full JSON gösterimi (basit `<pre>`), kullanıcı diff görmek için göz gezdirir; ileride visual diff library eklenebilir (Faz 9 polish)
- **Kendi hesabını pasifleştirememe** — frontend guard. Production'da backend'de de zorunlu hale getirilmeli (Faz N+1 NestJS geçişinde)

### Faz 8 Tamamlandı (2026-05-16) — CSV Import/Export

**Lib:**
- `lib/csv.ts` — papaparse wrapper:
  - `parseCsvFile(file)` — header trim, skipEmptyLines
  - `detectColumnMapping(headers)` — Türkçe + İngilizce kelime patterns'leri ile otomatik eşleme (`HEADER_PATTERNS`)
  - `normalizeRelation(raw)` — "anne"/"mother"/etc → ContactRelation enum (`RELATION_MAP`)
  - `applyMapping(rows, mapping)` → `CsvStudentRow[]`
  - `validatePreview` — zorunlu alanlar (fullName, phone) + uyarılar
  - `buildSampleCsv()` — örnek şablon string'i
  - `downloadAsCsv(filename, content)` — tarayıcıda indirme tetikler

**Hook:**
- `hooks/useCsv.ts` — `useImportCsv` (invalidates students/contacts/blacklist/dashboard), `useExportCsv`

**UI:**
- `features/csv/CsvImportCard.tsx` — 3 step state machine:
  1. **select**: drag-drop + dosya seç + örnek şablon indir
  2. **map**: 8 alan için Select dropdown + 10 satır preview tablosu + validation (zorunlu alanlar + invalid phone count)
  3. **result**: stat kartları (toplam/eklendi/atlandı/hatalı) + her hata bucket için "CSV indir" (duplicate/blacklisted/invalid)
- `features/csv/CsvExportCard.tsx` — tek tıkla `ogrenciler-YYYY-MM-DD.csv` indirir
- `features/csv/CsvPage.tsx` — import + export iki kart yan yana
- `routes/PlaceholderPage.tsx` silindi (artık kullanılmıyor)

**Routing:**
- `/csv` lazy + admin-only — placeholder silindi

**Doğrulama:**
- 51 test ✅
- `tsc -b` temiz, `vite build` 5.67s
- CsvPage chunk: 35KB (papaparse dahil — lazy)

**Önemli kararlar:**
- **Web Worker yok** — papaparse main thread'de yeterli (~5-50K satır kabul edilebilir). Plan'da öngörülmüştü ama prototip için fazla
- **Backend tüm validasyonu yapıyor** — frontend sadece dosyayı parse + eşle + gönder. mockClient `importStudents` zaten blacklist/duplicate/invalid'i ayırıyor (Faz 1)
- **Auto-detect öncelikli** — exact match → partial contains; kullanıcı yine de manuel düzeltebilir
- **Hata bucket'ları indirilebilir** — kullanıcı CSV'sini düzeltip yeniden yükleyebilir

### Faz 9 Tamamlandı (2026-05-16) — Test + Polish (son faz)

**Testler eklendi (+22 yeni):**
- `lib/csv.test.ts` — detectColumnMapping (TR/EN), normalizeRelation, applyMapping, validatePreview, buildSampleCsv
- `components/PhoneInput.test.tsx` — blur formatting (RTL + userEvent)
- `components/RoleGuard.test.tsx` — role/permission/fallback (Zustand store manipule edilerek)
- `@testing-library/dom` eklendi (peer dep eksikti)

**Error Boundary:**
- `components/ErrorBoundary.tsx` — root-level, App.tsx en dışta sarmaladı
- Hata mesajı + "Yeniden dene" / "Sayfayı yenile" butonları
- `componentDidCatch` console'a log eder (Sentry vs. buraya bağlanır)

**Dev Panel:**
- `components/DevPanel.tsx` — sadece `import.meta.env.DEV` modda
- Sağ alt köşede küçük floating button → genişlerse:
  - Hızlı kullanıcı değiştir (Admin / Teacher / Sales — tek tıkla logout + login)
  - Mock veriyi Reset & Reload
- Console helper hatırlatması (`__apiClient`, `__mockDb()`, `__resetMockDb()`)

**Bundle Optimize (Vite manualChunks):**
- `vendor-react`, `vendor-tanstack`, `vendor-radix`, `vendor-router`, `vendor-date-fns`, `vendor-recharts`, `vendor-faker`, `vendor-papaparse` ayrı chunk'lara ayrıldı
- **Ana index.js: 968KB → 109KB** (gzip: 320KB → 33KB) — ~10x küçülme
- `vendor-faker` (493KB) artık ayrı; mock client lazy yüklendiğinde browser'a iniyor
- `vendor-recharts` (421KB) zaten lazy (sadece dashboard'a girişte)
- Vendor chunk'lar cache'lenir; sadece bizim kod değişince yeniden indirilir

**README.md:**
- Kullanıcı-bakan kapsamlı doküman: setup, mock kullanıcılar, özellikler, komutlar, mimari, NestJS geçiş yol haritası, faz geçmişi, sınırlamalar, test
- `CLAUDE.md` (bu dosya) developer notları olarak ayrıldı

**Doğrulama:**
- **73 test ✅** (51 → 73, +22 yeni)
- `tsc -b` temiz, `vite build` 5.61s
- Build uyarısı yok (chunkSizeWarningLimit 600KB'a yükseltildi)

**Önemli kararlar:**
- **`manualChunks` strict ayrım** — özellikle faker ve recharts gibi büyük lib'ler tek başına chunk'a alındı; cache stratejisi için ideal
- **Dev Panel sadece DEV** — production build'de bundle'a dahil edilmez (`import.meta.env.DEV` Vite tree-shake'inde dead code elimination)
- **Error Boundary console.error** — production'da Sentry'ye bağlanması gereken nokta belirgin
- **CSV worker'a geçilmedi** — papaparse main thread'de ≤50K satır pratik; ihtiyaç çıkarsa eklenir

---

## 🎉 Prototip Tamamlandı

- 9 faz, 73 test ✅
- 5000 öğrenci / ~13000 kontak / ~30000 arama kaydı mock seed
- RBAC 4 katmanlı + audit log + blacklist guard tam fonksiyonel
- Demo'ya hazır. Backend (NestJS + PostgreSQL) geçişi için yol haritası README'de.

Sonraki iş: backend implementasyonu (Faz N+1) veya prototip üzerinden iterasyonlar.

### 2026-05-17 — Custom Renk Seçici

**`lib/badgeColors.ts` genişletildi:**
- `ColorValue = PaletteKey | string` (hex de kabul eder)
- `isHex` ve `isPaletteKey` type-guard helper'ları
- `contrastForegroundFor(hex)` — WCAG relative luminance ile **otomatik kontrast** (açık zemin → siyah text, koyu → beyaz)
- `paletteStyle(value)` ve `paletteDotStyle(value)` hex değerleri normalize eder

**Domain:**
- `ColorValue` tipi `appearance.ts` export edildi
- `BadgeColorMap.roles/actions` artık `Record<*, ColorValue>` (PaletteKey | string)

**UI:**
- `PaletteSwatchPicker` — 13 hazır swatch + **14. "Pipette" swatch'ı**:
  - Seçili değilken: conic-gradient rainbow + pipette ikonu
  - Tıklanınca gizli native `<input type="color">` açılır
  - Hex seçilince anında onChange (mutation tetiklenir, herkese yansır)
  - Hex seçiliyse: hex değer chip'in yanında gösterilir (örn. "→ #7c3aed")

**Kullanıcı akışı:**
1. Admin → Ayarlar → Renk Paleti
2. Bir rol/aksiyon için pipette swatch'a tıkla → native color picker
3. Renk seç → anında kaydedilir, UsersPage/AuditLog'da yansır
4. Kontrast otomatik: koyu hex → beyaz text, açık hex → siyah text
5. Bir başka swatch'a tıklamak custom seçimi iptal eder

**Doğrulama:**
- 73 test ✅ (etkilenmedi — hook tipleri ColorValue'ya genişledi, mevcut testler hala geçer)
- `tsc -b` temiz, `vite build` 6.53s

**Önemli kararlar:**
- **String tip + helper-guarded** — TypeScript literal union'ı genişlettiğimizden literal güvenliği kaybedildi, ama yardımcı fonksiyonlar normalize ediyor. Backend NestJS'e geçişte de string olarak saklanır
- **WCAG luminance threshold 0.5** — basit ve görsel olarak yeterli (formal AA seviyesi için 4.5:1 oran daha sıkı ama prototip için bu yeterli)
- **Native `<input type="color">`** — extra dependency yok, mobil destek dahil. Custom picker library overkill
- **Conic-gradient rainbow swatch** — kullanıcı pipette ikonunu görür görmez "custom renk" olduğunu anlar (görsel ipucu)
