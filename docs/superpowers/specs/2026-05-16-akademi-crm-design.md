# Akademi CRM — Tasarım Dokümanı

**Tarih:** 2026-05-16
**Faz:** Frontend prototip (mock-first), production geçişi için NestJS+PostgreSQL hazırlığı

---

## 1. Amaç ve Kapsam

Bir dershane için **300K-350K telefon numarası ve ilişkili öğrenci/aktivite verisini** yönetecek, RBAC tabanlı, performanslı bir CRM sistemi.

**Bu faz:** React + TypeScript + mock data ile çalışan, sonradan NestJS+PostgreSQL backend'e **kodda minimum değişiklikle** bağlanabilecek bir frontend prototipi.

### Dahil Olan
- RBAC (Admin / Teacher / Sales) ve rol bazlı veri görünürlüğü
- Öğrenci merkezli veri modeli (çoklu kontak: Anne, Baba, Abi, Kendisi vb.)
- Arama log'u (statü + serbest not + `last_action_date`)
- Dinamik `next_call_date` (Admin tarafından konfigüre edilebilir periyotlar)
- Threshold alert (varsayılan 3 gün, konfigüre edilebilir)
- Blacklist (sebep zorunlu, yeniden ekleme bloklu, normalleştirilmiş numara üzerinden)
- CSV import/export (toplu yükleme + duplicate/blacklist raporu)
- Full-text search & filtreleme (DataTable üzerinde)
- Role'e özel dashboard (bugün aranacaklar, gecikmiş, performans)
- Audit log (mutasyonlar)
- Activity timeline (öğrenci detay sayfasında)
- Server-side pagination + virtual scrolling (mock'ta dahi gerçek davranış)

### Hariç (Bu Faz)
- Gerçek backend (NestJS + Prisma + PostgreSQL) — sonraki faz
- Gerçek auth (JWT/refresh) — mock login + 3 hazır kullanıcı
- VOIP entegrasyonu / çağrı kaydı
- Email/SMS bildirimi
- Lead pipeline / kampanya yönetimi (etiketler ile minimal karşılanır)
- KVKK panel (veri saklama/silme talebi akışı)
- Mobil uygulama

---

## 2. Tech Stack

| Alan | Seçim | Sebep |
|------|-------|-------|
| Build | Vite + React 18 + TypeScript (strict) | Hızlı dev server, modern ESM |
| Router | React Router v6 | Lazy + protected route'lar için olgun |
| State (UI/auth) | Zustand | Hafif, boilerplate yok |
| State (server) | TanStack Query | Cache, invalidation, optimistic updates — mock ve gerçek API aynı arayüz |
| UI | shadcn/ui + Tailwind | Kontrol bizde, customizable, kod size düşük |
| Table | TanStack Table + TanStack Virtual | 350K satır için satır seviyesi virtualization |
| Forms | React Hook Form + Zod | Validation şeması ileride backend'le paylaşılabilir |
| Charts | Recharts | Dashboard için yeterli |
| Date | date-fns | Tree-shakeable, immutable |
| Mock data | @faker-js/faker | Realistic seed |
| CSV | papaparse | Streaming parse, büyük dosya destekli |
| Test | Vitest + React Testing Library | Core logic (scheduling, blacklist, RBAC) için |
| Lint/Format | ESLint + Prettier | Standart |

---

## 3. Klasör Yapısı

```
src/
├── domain/                    # Saf tipler (backend DTO'larıyla 1:1 eşleşir)
│   ├── user.ts
│   ├── student.ts
│   ├── contact.ts
│   ├── call-log.ts
│   ├── blacklist.ts
│   ├── config.ts
│   └── audit-log.ts
├── api/                       # API soyutlama katmanı
│   ├── client.ts              # ApiClient interface
│   ├── errors.ts              # ApiError, BlacklistedError, ForbiddenError, ...
│   ├── mock/
│   │   ├── mockClient.ts      # ApiClient impl (in-memory + localStorage)
│   │   ├── seed.ts            # faker.js seed (5-10K student)
│   │   └── repos/             # Mock "repository"ler — backend repo pattern'i taklit eder
│   └── http/                  # (ileride) gerçek HTTP impl — stub bırakılır
├── features/
│   ├── auth/                  # Login, logout, mock user switcher
│   ├── students/              # List, detail, create, edit, assign
│   ├── contacts/              # Student detay'da inline yönetim
│   ├── call-logs/             # Status form, modal, list
│   ├── blacklist/             # List, add, remove (admin)
│   ├── dashboard/             # Role'e göre üç farklı dashboard
│   ├── csv/                   # Import wizard + export
│   ├── audit/                 # Audit log viewer (admin)
│   └── admin/                 # Config (period/threshold), user yönetimi
├── components/
│   ├── ui/                    # shadcn/ui generated
│   ├── DataTable/             # TanStack Table wrapper (virtual + server-side)
│   ├── RoleGuard.tsx
│   ├── AlertBadge.tsx
│   ├── PhoneInput.tsx         # Normalize-on-blur
│   └── ConfirmDialog.tsx
├── lib/
│   ├── phone.ts               # normalizePhone, formatPhone
│   ├── scheduling.ts          # computeNextCallDate, isInThreshold
│   ├── rbac.ts                # permission matrix
│   ├── csv.ts                 # parse, validate, batch insert
│   └── date.ts                # date-fns wrappers (TR locale)
├── hooks/
│   ├── useAuth.ts
│   ├── usePermission.ts
│   ├── useStudents.ts         # TanStack Query
│   ├── useCallLogs.ts
│   ├── useBlacklist.ts
│   └── useConfig.ts
├── routes/
│   ├── index.tsx              # Router definition
│   ├── ProtectedRoute.tsx
│   └── routes.ts              # Route → required roles map
├── store/
│   └── authStore.ts           # Zustand: currentUser, login, logout
├── styles/
│   └── globals.css            # Tailwind base
├── App.tsx
└── main.tsx
```

---

## 4. Veri Modeli

> Bu tipler PostgreSQL şeması ile **birebir uyumludur**. Geçiş sırasında DTO/Prisma model'lere aynen taşınır.

### User
```ts
type Role = 'admin' | 'teacher' | 'sales'

interface User {
  id: string                      // uuid
  email: string                   // UNIQUE
  name: string
  role: Role
  isActive: boolean
  createdAt: string               // ISO
}
```

### Student
```ts
interface Student {
  id: string
  fullName: string
  grade?: string                  // "9", "10", "11", "12", "Mezun", ...
  school?: string
  notes?: string
  assignedTeacherId?: string      // FK User
  assignedSalesId?: string        // FK User
  source?: string                 // "referans" | "reklam" | "walk-in" | ...
  tags: string[]                  // ["matematik", "yks", "öncelikli"]
  createdAt: string
  updatedAt: string
  createdBy: string               // FK User
}
```

### Contact
```ts
type ContactRelation = 'mother' | 'father' | 'sibling' | 'self' | 'guardian' | 'other'

interface Contact {
  id: string
  studentId: string               // FK Student
  relation: ContactRelation
  contactName: string             // "Ayşe Yılmaz"
  phoneRaw: string                // "+90 532 123 45 67" (giriş)
  phoneNormalized: string         // "905321234567" — UNIQUE index
  isPrimary: boolean
  lastActionDate?: string         // ISO; en son call_log'tan derive
  nextCallDate?: string           // ISO; status değiştiğinde compute
  currentStatus?: CallStatus      // en son call_log status'u
  isActive: boolean               // soft delete (blacklist'e gidince false)
  createdAt: string
  updatedAt: string
}
```

### CallLog
```ts
type CallStatus = 'unreachable' | 'talked' | 'call_later' | 'wrong_number' | 'busy'

interface CallLog {
  id: string
  contactId: string               // FK Contact
  userId: string                  // FK User (kim aradı)
  status: CallStatus
  note: string                    // serbest metin
  calledAt: string                // ISO
  nextCallDate: string            // ISO (compute edilmiş, snapshot)
}
```

### Blacklist
```ts
interface BlacklistEntry {
  id: string
  phoneNormalized: string         // UNIQUE
  studentName?: string            // referans için
  reason: string                  // ZORUNLU
  addedBy: string                 // FK User
  addedAt: string
  contactIdAtTimeOfAdd?: string   // soft delete sonrası referans
}
```

### Config
```ts
type ConfigKey =
  | 'period_unreachable_days'     // default 3
  | 'period_talked_months'        // default 6
  | 'period_call_later_days'      // default 7
  | 'period_busy_days'            // default 1
  | 'period_wrong_number_days'    // default 30
  | 'threshold_days'              // default 3

interface ConfigEntry {
  key: ConfigKey
  value: number
  updatedAt: string
  updatedBy: string
}
```

### AuditLog
```ts
type AuditAction =
  | 'create' | 'update' | 'delete' | 'assign'
  | 'blacklist_add' | 'blacklist_remove'
  | 'config_change' | 'csv_import' | 'login'

interface AuditLog {
  id: string
  userId: string
  action: AuditAction
  entityType: 'student' | 'contact' | 'call_log' | 'blacklist' | 'config' | 'user'
  entityId: string
  before?: unknown                // JSON
  after?: unknown                 // JSON
  at: string                      // ISO
}
```

### PostgreSQL Index Stratejisi (geçişte uygulanacak)
- `users(email)` UNIQUE
- `contacts(phone_normalized)` UNIQUE
- `contacts(next_call_date)` partial WHERE `is_active = true`
- `contacts(assigned_sales_id, next_call_date)` composite (Sales dashboard'u)
- `contacts(assigned_teacher_id)` partial
- `call_logs(contact_id, called_at DESC)`
- `call_logs(user_id, called_at DESC)` (audit + performans)
- `blacklist(phone_normalized)` UNIQUE
- `students` üzerinde `pg_trgm` GIN index (`full_name`, `school` üzerinde full-text)
- `audit_logs(entity_type, entity_id, at DESC)`
- `audit_logs(user_id, at DESC)`

---

## 5. API Soyutlama Katmanı

### 5.1. Interface

```ts
// api/client.ts
export interface ListParams {
  page: number
  pageSize: number
  search?: string
  filters?: Record<string, unknown>
  sort?: { field: string; dir: 'asc' | 'desc' }
}

export interface Paginated<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
}

export interface ApiClient {
  auth: {
    login(email: string, password: string): Promise<{ user: User; token: string }>
    me(): Promise<User>
    logout(): Promise<void>
  }
  users: {
    list(): Promise<User[]>                          // admin only
    create(dto: CreateUserDto): Promise<User>
    update(id: string, dto: UpdateUserDto): Promise<User>
  }
  students: {
    list(params: ListParams): Promise<Paginated<Student>>
    get(id: string): Promise<Student & { contacts: Contact[] }>
    create(dto: CreateStudentDto): Promise<Student>
    update(id: string, dto: UpdateStudentDto): Promise<Student>
    assign(id: string, dto: AssignDto): Promise<Student>
  }
  contacts: {
    create(dto: CreateContactDto): Promise<Contact>  // ← blacklist check
    update(id: string, dto: UpdateContactDto): Promise<Contact>
    moveToBlacklist(id: string, reason: string): Promise<void>
  }
  callLogs: {
    listByContact(contactId: string): Promise<CallLog[]>
    create(dto: CreateCallLogDto): Promise<CallLog>  // ← side effect: next_call_date update
  }
  blacklist: {
    list(params: ListParams): Promise<Paginated<BlacklistEntry>>
    lookup(phoneNormalized: string): Promise<BlacklistEntry | null>
    add(dto: AddBlacklistDto): Promise<BlacklistEntry>
    remove(id: string): Promise<void>                // admin only
  }
  config: {
    getAll(): Promise<ConfigEntry[]>
    update(key: ConfigKey, value: number): Promise<ConfigEntry>
  }
  audit: {
    list(params: ListParams): Promise<Paginated<AuditLog>>
  }
  csv: {
    importStudents(rows: CsvStudentRow[]): Promise<CsvImportReport>
    exportStudents(filter?: object): Promise<Blob>
  }
  dashboard: {
    summary(): Promise<DashboardSummary>             // role-aware
  }
}
```

### 5.2. Mock Implementation Stratejisi

- `createMockClient()` factory → in-memory store + localStorage persistence
- Repository pattern: `MockStudentRepo`, `MockContactRepo`, ... — her biri filter/paginate/sort destekler
- **RBAC mock client içinde uygulanır** (currentUser.role'e göre filtre)
- Realistic latency: `await delay(50 + random(150))` her çağrıda
- Hata simülasyonu: %1 ihtimalle network hatası (toggle ile kapatılabilir)
- Seed: ilk yüklemede 5-10K student, 15-25K contact, 30-50K call log
- Reset: dev panel'de "Reset Mock Data" butonu

### 5.3. Backend'e Geçiş

```ts
// main.ts
const client: ApiClient =
  import.meta.env.VITE_API_MODE === 'http'
    ? createHttpClient({ baseUrl: import.meta.env.VITE_API_URL })
    : createMockClient()

// Bileşenler/hooks tek satır değişmez.
```

---

## 6. RBAC

### 6.1. Rol Matrisi

| Action | Admin | Teacher | Sales |
|--------|:-:|:-:|:-:|
| Student list (all) | ✓ | atanan | atanan |
| Student create | ✓ | — | — |
| Student edit | ✓ | atanan (`notes`, `tags`) | atanan (`notes`, `tags`, `source`) — atama/grade/school değiştiremez |
| Student assign | ✓ | — | — |
| Contact create | ✓ | atanan | atanan |
| Contact edit | ✓ | atanan | atanan |
| Call log create | ✓ | atanan | atanan |
| Blacklist list (sayfa) | ✓ | — | — |
| Blacklist add | ✓ | ✓ (atanan) | ✓ (atanan) |
| Blacklist remove / edit | ✓ | — | — |
| Config | ✓ | — | — |
| User mgmt | ✓ | — | — |
| Audit log | ✓ | — | — |
| CSV import | ✓ | — | — |
| Dashboard | tüm metrikler | kendi | kendi |

### 6.2. Uygulama Katmanları

1. **Route seviyesi:** `<ProtectedRoute roles={['admin']}>` — yetkisizse `/forbidden`
2. **Component seviyesi:** `<RoleGuard roles={['admin', 'teacher']}>` — yetkisizse render etmez
3. **Action seviyesi:** `usePermission('students.assign')` hook → buton disable/hide
4. **Data seviyesi:** API client `list`'ler currentUser scope'unda filtreler

> Backend'e geçişte 4. katman repository scope'una; 1-3 frontend'de aynen kalır. Backend ayrıca `@Roles()` decorator + JWT guard ile katmanları doubler.

---

## 7. Core İş Mantığı

### 7.1. Telefon Normalizasyonu (`lib/phone.ts`)

```ts
// Tüm Türkiye numaralarını "905XXXXXXXXX" formatına çeker
function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, '')
  if (digits.startsWith('90') && digits.length === 12) return digits
  if (digits.startsWith('0') && digits.length === 11) return '9' + digits
  if (digits.length === 10) return '90' + digits
  throw new InvalidPhoneError(input)
}

function formatPhone(normalized: string): string {
  // "905321234567" → "+90 532 123 45 67"
}
```

**Kural:** Tüm `Contact.phoneNormalized`, `Blacklist.phoneNormalized` bu fonksiyondan geçer. UI'da `PhoneInput` component'i blur'da normalize eder + format gösterir.

### 7.2. Dinamik Next Call Date (`lib/scheduling.ts`)

```ts
function computeNextCallDate(
  status: CallStatus,
  config: Record<ConfigKey, number>,
  base: Date = new Date()
): Date {
  switch (status) {
    case 'unreachable':  return addDays(base, config.period_unreachable_days)
    case 'busy':         return addDays(base, config.period_busy_days)
    case 'call_later':   return addDays(base, config.period_call_later_days)
    case 'wrong_number': return addDays(base, config.period_wrong_number_days)
    case 'talked':       return addMonths(base, config.period_talked_months)
  }
}
```

**Çağrı sırası (CallLog create):**
1. `nextCallDate = computeNextCallDate(status, config, calledAt)`
2. CallLog kayıt edilir (snapshot olarak `nextCallDate` saklanır)
3. Parent Contact güncellenir: `lastActionDate = calledAt`, `nextCallDate = computed`, `currentStatus = status`
4. AuditLog yazılır

### 7.3. Threshold Alert (`lib/scheduling.ts`)

```ts
function getAlertLevel(
  nextCallDate: string | undefined,
  thresholdDays: number,
  now: Date = new Date()
): 'overdue' | 'soon' | 'ok' | 'none' {
  if (!nextCallDate) return 'none'
  const diff = differenceInDays(new Date(nextCallDate), now)
  if (diff < 0) return 'overdue'        // kırmızı
  if (diff <= thresholdDays) return 'soon'  // sarı
  return 'ok'
}
```

UI: DataTable satırında `<AlertBadge level={getAlertLevel(...)}>` — kırmızı/sarı/yeşil.

### 7.4. Blacklist Guard

```ts
// contacts.create / contacts.update içinde:
async function createContact(dto: CreateContactDto, currentUser: User) {
  const normalized = normalizePhone(dto.phoneRaw)
  const existing = await blacklist.lookup(normalized)
  if (existing) {
    throw new BlacklistedError(
      `Bu numara ${formatDate(existing.addedAt)} tarihinde ` +
      `"${existing.reason}" sebebiyle kara listeye alındığı için eklenemez.`
    )
  }
  // ... insert
  await audit.log({ action: 'create', entityType: 'contact', ... })
}
```

`BlacklistedError` UI'da toast olarak gösterilir (sebep + tarih ile).

---

## 8. Kritik Eklemeler

### 8.1. CSV Import

- **Wizard:** Dosya yükle → kolon eşleme → preview (ilk 10 satır) → validate (full) → onayla → import
- **Validasyon:**
  - Telefon normalize edilebiliyor mu?
  - Blacklist'te mi?
  - Aynı numara CSV içinde tekrarlıyor mu?
- **Rapor:** `{ inserted, duplicates, blacklisted, invalid }` — her biri için CSV indirilebilir
- **Performance:** Web Worker'da parse, batch insert (1000'lik chunk)

### 8.2. Search & Filter

DataTable header bar:
- Genel arama (isim, telefon, okul) — debounce 300ms
- Filtreler: status, atanan kullanıcı, tag, source, alert-only toggle, tarih aralığı
- URL'de saklanır (paylaşılabilir filtre)

### 8.3. Dashboard

**Admin:**
- Bugün aranacaklar (tüm sistem) sayısı
- Gecikmiş aramalar
- Son 7 gün: günlük arama sayısı (line chart)
- Statü dağılımı (pie)
- Agent leaderboard (en çok arama yapan)
- Yeni eklemeler (bugün/hafta)

**Teacher / Sales:**
- Bana atanan: bugün aranacaklar
- Gecikmiş aramalarım
- Bu hafta yaptıklarım
- Yaklaşan threshold'lar (sonraki 7 gün)

### 8.4. Audit Log

- Admin only sayfa
- Filtreler: kullanıcı, action, entity, tarih aralığı
- Detay drawer: before/after diff JSON viewer
- CSV export

### 8.5. Activity Timeline

Student detay sayfasında sağ panel:
- Kronolojik akış: call log + atama değişimi + kontak ekleme/blacklist
- Her satır: ikon + actor + zaman (relative + absolute tooltip) + detay

---

## 9. Performans Stratejisi

### Frontend
- **TanStack Virtual**: Her sayfa max 100 satır görselleştirir
- **Server-side pagination**: `pageSize=50` default, sayfalama URL'de
- **Debounced search** (300ms)
- **TanStack Query cache**: 30s staleTime, 5dk gcTime
- **Lazy route**: Her feature ayrı bundle (`React.lazy`)
- **Optimistic updates**: Call log eklerken UI anında günceller, hata varsa rollback

### Backend (geçişte uygulanacak)
- Section 4'teki index'ler
- Repository'lerde `SELECT` sadece gerekli kolonlar
- `EXPLAIN ANALYZE` ile sorgu denetimi
- Connection pool (pgbouncer)
- Redis cache: `config`, blacklist lookup, hot dashboard metrikleri
- Sorgular `assignedSalesId`/`assignedTeacherId` ile DAİMA scope'lanır (RBAC + index kullanımı)

---

## 10. Hata Yönetimi

### API katmanı
- `ApiError` base class
- Spesifik: `BlacklistedError`, `ForbiddenError`, `ValidationError`, `NotFoundError`, `NetworkError`
- Her birinde `code: string` + `message: string` + opsiyonel `details`

### UI
- TanStack Query `onError` global handler → toast
- Form hataları: React Hook Form `setError` ile field bazında
- Critical errors: Error boundary + fallback sayfa

---

## 11. Test Stratejisi

**Birim test (Vitest):**
- `lib/phone.ts` — tüm format varyasyonları
- `lib/scheduling.ts` — her statü + edge case'ler
- `lib/rbac.ts` — permission matrix
- `lib/csv.ts` — parse + validate

**Component test (RTL):**
- `RoleGuard`, `AlertBadge`, `PhoneInput`
- `BlacklistGuard` akışı (form → API → toast)

**Integration test:**
- Login → student list → call log ekle → next_call_date doğru hesaplandı mı?
- CSV import → duplicate raporu
- Blacklist'e at → tekrar eklemeye çalış → engel

**Hariç:** E2E (bu fazda; production'da Playwright eklenecek)

---

## 12. Mock Kullanıcılar (Auth)

Login ekranında 3 hazır kullanıcı:

| Email | Password | Rol |
|-------|----------|-----|
| `admin@akademi.dev` | `admin` | Admin |
| `teacher@akademi.dev` | `teacher` | Teacher |
| `sales@akademi.dev` | `sales` | Sales |

"Hızlı giriş" butonları da olacak (dev experience için).

---

## 13. NestJS Geçiş Yol Haritası (Sonraki Faz)

1. Monorepo'ya geç (`apps/web`, `apps/api`, `packages/domain`)
2. `domain/` paketini paylaşılan tipler olarak ayır
3. NestJS modülleri: `AuthModule`, `StudentsModule`, `ContactsModule`, `CallLogsModule`, `BlacklistModule`, `ConfigModule`, `AuditModule`, `CsvModule`, `DashboardModule`
4. Prisma schema'yı `domain/` tiplerinden türet
5. Repository'leri Prisma ile yaz, scope'ları (RBAC) `currentUser` context'inde uygula
6. JWT auth + `@Roles()` decorator + global `RolesGuard`
7. Global `AuditInterceptor` — mutasyonları otomatik logla
8. Validation pipe (class-validator/Zod)
9. `api/http/httpClient.ts` doldur, env switch yap, frontend dokunmasın
10. Index'leri Prisma migration'a ekle, `EXPLAIN ANALYZE` ile doğrula

---

## 14. Açık Kararlar (Implementasyon Sırasında Netleşecek)

- Mock data seed boyutu: 5K vs 10K student (virtual scroll testi için 10K önerilir, ilk yüklemede biraz yavaşlık olabilir)
- CSV kolon eşleme: zorunlu kolonlar `fullName`, `phone`, `relation`; geri kalanlar opsiyonel
- Tag yönetimi: free-form vs admin-managed taxonomi (free-form ile başlanır, sonra disipline edilir)
- Audit log retention: prototipte sınırsız, production'da 90 gün + arşiv

Bu açık kararlar **implementasyon planı yazılırken** doldurulacak.
