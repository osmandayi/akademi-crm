import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PhoneInput } from './PhoneInput'

describe('PhoneInput', () => {
  it('renders as a tel input', () => {
    render(<PhoneInput defaultValue="" placeholder="Telefon" />)
    const input = screen.getByPlaceholderText('Telefon') as HTMLInputElement
    expect(input.type).toBe('tel')
  })

  it('reformats value on blur when valid', async () => {
    const user = userEvent.setup()
    render(<PhoneInput defaultValue="" placeholder="Telefon" />)
    const input = screen.getByPlaceholderText('Telefon') as HTMLInputElement
    await user.type(input, '05321234567')
    await user.tab() // trigger blur
    expect(input.value).toBe('+90 532 123 45 67')
  })

  it('keeps raw value when invalid', async () => {
    const user = userEvent.setup()
    render(<PhoneInput defaultValue="" placeholder="Telefon" />)
    const input = screen.getByPlaceholderText('Telefon') as HTMLInputElement
    await user.type(input, '123')
    await user.tab()
    expect(input.value).toBe('123')
  })

  it('handles various input shapes via normalization', async () => {
    const user = userEvent.setup()
    render(<PhoneInput defaultValue="" placeholder="Telefon" />)
    const input = screen.getByPlaceholderText('Telefon') as HTMLInputElement
    await user.type(input, '+90 532 123 45 67')
    await user.tab()
    expect(input.value).toBe('+90 532 123 45 67')
  })
})
