# Akademi CRM

Bir dershane için 300K-350K telefon numarası ve ilişkili öğrenci/aktivite verisini yöneten, RBAC tabanlı CRM uygulamasının **frontend prototipi**. React + TypeScript + mock data ile çalışır; sonradan **kod değişikliği olmadan** NestJS + PostgreSQL backend'e bağlanabilecek şekilde tasarlanmıştır.

## Hızlı Başlangıç

```bash
npm install
npm run dev          # localhost:5173
```

İlk açılışta browser bir kez seed üretir (~5000 öğrenci, ~13000 kontak, ~30000 arama kaydı). Veriler `localStorage`'da kalır; refresh sonrası kaybolmaz.

### Hazır Kullanıcılar

| Email | Parola | Rol |
|-------|--------|-----|
| `admin@akademi.dev` | `admin` | Admin (tüm yetkiler) |
| `teacher@akademi.dev` | `teacher` | Öğretmen (atanan öğrenciler) |
| `sales@akademi.dev` | `sales` | Satış Danışmanı (atananlar) |

Login ekranında "Hızlı Giriş" butonları veya sağ alt köşedeki **Dev Panel** ile hızlıca değiştirebilirsiniz.

## Özellikler

### Roller ve Yetkilendirme
- **Admin**: Tüm öğrenciler, atama, blacklist yönetimi, config, kullanıcılar, denetim kayıtları
- **Teacher/Sales**: Sadece kendine atanan öğrenciler, arama kaydı, blacklist'e ekleme (görüntüleyemez)

### İş Mantığı
- **Öğrenci → çoklu kontak** (Anne, Baba, Kardeş, Kendisi, Vasi, Diğer)
- **Arama kaydı**: 5 statü (Ulaşılamadı / Görüşüldü / Sonra Aranacak / Yanlış Numara / Meşgul) + serbest not
- **Dinamik periyot**: Her statü için bir sonraki arama tarihi otomatik hesaplanır. Periyotlar admin tarafından `/admin/config`'ten değiştirilebilir
- **Threshold alert**: Sıradaki arama tarihine yakın olanlar UI'da sarı/kırmızı rozetle gösterilir
- **Blacklist**: Numara eklendiği anda blacklist kontrolü; bulunursa sebep + tarih ile reddedilir
- **Aktivite Timeline**: Her öğrenci için kronolojik feed (aramalar, atamalar, kontak eklemeleri, blacklist hareketleri)
- **Audit Log**: Tüm mutasyonlar otomatik kayıt altına alınır; admin filtreleyebilir
- **CSV Import/Export**: Türkçe/İngilizce header otomatik tanıma, validasyon, duplicate/blacklist/invalid bucket'ları indirilebilir
- **Dashboard**: Role-aware metrikler + recharts grafikleri

## Komutlar

```bash
npm run dev          # Geliştirme sunucusu
npm run build        # tsc + production build
npm run preview      # build'i preview et
npm run test         # vitest watch
npm run test:run     # vitest tek seferlik (CI)
npm run lint
npm run format
```

## Mimari

```
src/
├── domain/          # Saf TypeScript tipler — backend DTO'larıyla 1:1 uyumlu
├── api/
│   ├── client.ts    # ApiClient interface (sözleşme)
│   ├── errors.ts    # ApiError hiyerarşisi
│   ├── mock/        # In-memory + localStorage impl (faker.js ile seed)
│   └── http/        # (Faz N+1) Gerçek NestJS bağlantısı
├── features/        # Domain bazlı: auth, students, contacts, call-logs, blacklist,
│                    #                csv, dashboard, admin
├── components/      # Paylaşılan UI (shadcn/ui + custom)
├── lib/             # phone, scheduling, rbac, csv, date, cn
├── hooks/           # TanStack Query hooks + auth
├── routes/          # React Router v7 (lazy + ProtectedRoute)
├── store/           # Zustand (auth)
└── styles/
```

**Anahtar tasarım kararları:**

- **Mock-first API**: Tüm UI `apiClient` interface üzerinden konuşur. `VITE_API_MODE=http` ile gerçek backend'e geçilir; **bileşenler değişmez**
- **Repository pattern**: mockClient repo'lara delegate eder — NestJS service'leriyle aynı sınırlar
- **Saf domain tipleri**: Hiç framework import'u yok; Prisma model'lerine direkt taşınacak
- **Telefon normalizasyonu**: `phoneNormalized` her zaman `905XXXXXXXXX`; duplicate/blacklist lookup bu üzerinden
- **next_call_date snapshot**: Her CallLog'da o anki config'le hesaplanır; sonradan config değişirse eski kayıtlar etkilenmez
- **RBAC 4 katmanlı**: route → component → action hook → data scope; aynı `lib/rbac.ts` her katmanda kullanılır
- **Audit log otomatik**: mockClient mutasyonları wrap eder (NestJS interceptor'a denk)
- **Storage versioning**: `AKADEMI_CRM_DB_v2` — şema değişirse version bump → eski data discard

## NestJS Geçiş Yol Haritası

Backend ekleneceği zaman:

1. Monorepo'ya geç: `apps/web`, `apps/api`, `packages/domain` (paylaşılan tipler)
2. NestJS modülleri: Auth / Students / Contacts / CallLogs / Blacklist / Config / Audit / CSV / Dashboard
3. Prisma şemasını `domain/` tiplerinden türet — şema şu indekslerle:
   - `contacts(phone_normalized)` UNIQUE
   - `contacts(next_call_date)` partial WHERE `is_active`
   - `contacts(assigned_sales_id, next_call_date)` composite
   - `call_logs(contact_id, called_at DESC)`
   - `blacklist(phone_normalized)` UNIQUE
   - `audit_logs(entity_type, entity_id, at DESC)`
   - `students` için `pg_trgm` GIN (full-text)
4. Repository scope'larını `currentUser` context'inde uygula (frontend mock'tan aynı pattern)
5. JWT auth + `@Roles()` decorator + global `RolesGuard`
6. Global `AuditInterceptor` — mutasyonları otomatik logla
7. `api/http/httpClient.ts`'i doldur, env switch yap, **frontend dokunmaz**

## Faz Geçmişi

| Faz | Kapsam |
|-----|--------|
| 0 | İskele (Vite + React + TS + Tailwind + shadcn/ui) |
| 1 | Domain tipleri + Mock API katmanı (faker seed, RBAC scope, audit) |
| 2 | Auth (Zustand) + Routing (lazy) + Layout |
| 3 | Students & Contacts CRUD + DataTable (URL state) + Call Log akışı |
| 4 | Activity Timeline |
| 5 | Blacklist sayfası (admin) |
| 6 | Dashboard (role-aware, recharts) |
| 7 | Admin paneli (Config + Users + Audit) |
| 8 | CSV Import/Export (Türkçe header detection) |
| 9 | Testler + Polish (Error Boundary + Dev Panel + Bundle optimize) |

Detaylı kararlar için `CLAUDE.md` (geliştirici notları) ve `docs/superpowers/specs/2026-05-16-akademi-crm-design.md` (spec).

## Bilinen Sınırlamalar

- **localStorage 5-10MB limiti**: 5000 öğrenci verisi bu sınırın altında, ancak 50K+ kayıt için `idb-keyval`'a geçiş gerekebilir
- **Web Worker yok**: CSV parse main thread'de (≤50K satır pratik)
- **Mock auth**: Parolalar düz metin saklanır (sadece prototip). Backend geçişinde bcrypt + JWT
- **Tek dil**: Türkçe UI. i18n eklenecekse `lib/` altında message helper

## Test

```bash
npm run test:run
```

73 test geçer:
- `lib/phone.test.ts` — normalizasyon
- `lib/scheduling.test.ts` — periyot hesaplama + alert level
- `lib/rbac.test.ts` — permission matrix
- `lib/csv.test.ts` — auto-detect, relation mapping, validation
- `components/PhoneInput.test.tsx` — blur formatting
- `components/RoleGuard.test.tsx` — role + permission akışı
- `api/mock/mockClient.integration.test.ts` — uçtan uca akışlar (RBAC, blacklist, scheduling)

## Lisans

Prototip — iç kullanım.
