import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RoleGuard } from './RoleGuard'
import { useAuthStore } from '@/store/authStore'
import type { User } from '@/domain'

const makeUser = (role: 'admin' | 'teacher' | 'sales'): User => ({
  id: `u-${role}`,
  email: `${role}@test.dev`,
  name: role,
  role,
  isActive: true,
  createdAt: new Date().toISOString(),
})

function setUser(user: User | null) {
  useAuthStore.setState({ user, token: user ? 'mock-token' : null })
}

afterEach(() => {
  setUser(null)
})

describe('RoleGuard', () => {
  it('renders children when user has the required role', () => {
    setUser(makeUser('admin'))
    render(
      <RoleGuard roles="admin">
        <div>secret content</div>
      </RoleGuard>,
    )
    expect(screen.getByText('secret content')).toBeInTheDocument()
  })

  it('hides children when role mismatches', () => {
    setUser(makeUser('sales'))
    render(
      <RoleGuard roles="admin" fallback={<div>denied</div>}>
        <div>secret content</div>
      </RoleGuard>,
    )
    expect(screen.queryByText('secret content')).not.toBeInTheDocument()
    expect(screen.getByText('denied')).toBeInTheDocument()
  })

  it('supports role array', () => {
    setUser(makeUser('teacher'))
    render(
      <RoleGuard roles={['admin', 'teacher']}>
        <div>visible</div>
      </RoleGuard>,
    )
    expect(screen.getByText('visible')).toBeInTheDocument()
  })

  it('checks permission as well as role', () => {
    setUser(makeUser('sales'))
    render(
      <RoleGuard permissions="config.write" fallback={<div>nope</div>}>
        <div>config writable</div>
      </RoleGuard>,
    )
    expect(screen.getByText('nope')).toBeInTheDocument()
  })

  it('renders fallback when no user', () => {
    setUser(null)
    render(
      <RoleGuard roles="admin" fallback={<div>signin first</div>}>
        <div>x</div>
      </RoleGuard>,
    )
    expect(screen.getByText('signin first')).toBeInTheDocument()
  })
})
