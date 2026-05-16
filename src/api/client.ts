import type {
  AddBlacklistDto,
  AssignStudentDto,
  AuditLog,
  BadgeColorMap,
  BlacklistEntry,
  CallLog,
  ConfigEntry,
  ConfigKey,
  Contact,
  CreateCallLogDto,
  CreateContactDto,
  CreateStudentDto,
  CreateUserDto,
  CsvImportReport,
  CsvStudentRow,
  DashboardSummary,
  ListParams,
  Paginated,
  Student,
  TimelineEntry,
  UpdateContactDto,
  UpdateStudentDto,
  UpdateUserDto,
  User,
} from '@/domain'

type DeepPartial<T> = T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T

export interface LoginResult {
  user: User
  token: string
}

export interface StudentWithContacts extends Student {
  contacts: Contact[]
}

export interface ApiClient {
  auth: {
    login(email: string, password: string): Promise<LoginResult>
    me(): Promise<User>
    logout(): Promise<void>
  }

  users: {
    list(): Promise<User[]>
    create(dto: CreateUserDto): Promise<User>
    update(id: string, dto: UpdateUserDto): Promise<User>
  }

  students: {
    list(params: ListParams): Promise<Paginated<Student>>
    get(id: string): Promise<StudentWithContacts>
    create(dto: CreateStudentDto): Promise<Student>
    update(id: string, dto: UpdateStudentDto): Promise<Student>
    assign(id: string, dto: AssignStudentDto): Promise<Student>
    timeline(id: string): Promise<TimelineEntry[]>
  }

  contacts: {
    listByStudent(studentId: string): Promise<Contact[]>
    create(dto: CreateContactDto): Promise<Contact>
    update(id: string, dto: UpdateContactDto): Promise<Contact>
    moveToBlacklist(id: string, reason: string): Promise<void>
  }

  callLogs: {
    listByContact(contactId: string): Promise<CallLog[]>
    create(dto: CreateCallLogDto): Promise<CallLog>
  }

  blacklist: {
    list(params: ListParams): Promise<Paginated<BlacklistEntry>>
    lookup(phoneNormalized: string): Promise<BlacklistEntry | null>
    add(dto: AddBlacklistDto): Promise<BlacklistEntry>
    remove(id: string): Promise<void>
  }

  config: {
    getAll(): Promise<ConfigEntry[]>
    update(key: ConfigKey, value: number): Promise<ConfigEntry>
  }

  audit: {
    list(params: ListParams): Promise<Paginated<AuditLog>>
  }

  appearance: {
    /** Geçerli renk paletini döner; eksikse default'a fallback eder. */
    get(): Promise<BadgeColorMap>
    /** Sadece admin — kısmi güncelleme (örn. tek bir rolün rengi). */
    update(patch: DeepPartial<BadgeColorMap>): Promise<BadgeColorMap>
  }

  csv: {
    importStudents(rows: CsvStudentRow[]): Promise<CsvImportReport>
    exportStudents(filter?: Record<string, unknown>): Promise<Blob>
  }

  dashboard: {
    summary(): Promise<DashboardSummary>
  }
}
