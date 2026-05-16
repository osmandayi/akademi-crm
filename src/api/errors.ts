/**
 * Tüm API hatalarının base class'ı.
 * Backend'e geçtiğimizde HTTP client bu hiyerarşiye map'ler (status code → error class).
 */
export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export class NotFoundError extends ApiError {
  constructor(entity: string, id: string) {
    super('NOT_FOUND', `${entity} bulunamadı: ${id}`)
    this.name = 'NotFoundError'
  }
}

export class ForbiddenError extends ApiError {
  constructor(message = 'Bu işlem için yetkiniz yok.') {
    super('FORBIDDEN', message)
    this.name = 'ForbiddenError'
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message = 'Önce giriş yapmalısınız.') {
    super('UNAUTHORIZED', message)
    this.name = 'UnauthorizedError'
  }
}

export class ValidationError extends ApiError {
  constructor(
    message: string,
    public readonly fieldErrors?: Record<string, string>,
  ) {
    super('VALIDATION_ERROR', message, fieldErrors)
    this.name = 'ValidationError'
  }
}

/** Bir telefon numarası blacklist'te olduğu için reddedildiğinde fırlatılır. */
export class BlacklistedError extends ApiError {
  constructor(
    public readonly phoneNormalized: string,
    public readonly reason: string,
    public readonly addedAt: string,
  ) {
    const date = new Date(addedAt).toLocaleDateString('tr-TR')
    super(
      'BLACKLISTED',
      `Bu numara ${date} tarihinde "${reason}" sebebiyle kara listeye alındığı için eklenemez.`,
      { phoneNormalized, reason, addedAt },
    )
    this.name = 'BlacklistedError'
  }
}

export class DuplicatePhoneError extends ApiError {
  constructor(
    public readonly phoneNormalized: string,
    public readonly existingContactId: string,
  ) {
    super(
      'DUPLICATE_PHONE',
      `Bu numara zaten kayıtlı bir kişiye ait.`,
      { phoneNormalized, existingContactId },
    )
    this.name = 'DuplicatePhoneError'
  }
}

export class NetworkError extends ApiError {
  constructor(message = 'Ağ hatası — tekrar deneyin.') {
    super('NETWORK_ERROR', message)
    this.name = 'NetworkError'
  }
}
