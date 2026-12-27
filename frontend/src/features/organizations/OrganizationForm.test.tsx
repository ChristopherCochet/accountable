import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { fakeApi, renderWithApp } from '../../testUtils'
import { OrganizationForm } from './OrganizationForm'

function show(reply?: { status: number; body: unknown }) {
  const calls = fakeApi(reply ? { 'POST /api/organizations': reply } : {})
  const onClose = vi.fn()
  return { calls, onClose, user: renderWithApp(<OrganizationForm onClose={onClose} />) }
}

const save = () => screen.getByRole('button', { name: 'Save' })
const field = (name: string) => screen.getByLabelText(name)

describe('OrganizationForm', () => {
  it('needs a name, and spaces do not count', async () => {
    const { calls, user } = show()
    await user.type(field('Name'), '   ')
    await user.click(save())
    expect(await screen.findByText('Enter a name')).toBeVisible()
    expect(field('Name')).toHaveAttribute('aria-invalid', 'true')
    expect(calls).toEqual([])
  })

  it('checks the length and the web address', async () => {
    const { calls, user } = show()
    await user.click(field('Name'))
    await user.paste('x'.repeat(121))
    await user.type(field('Website'), 'javascript:alert(1)')
    await user.click(save())
    expect(await screen.findByText('Use at most 120 characters')).toBeVisible()
    expect(screen.getByText('Enter a web address, such as example.com')).toBeVisible()
    expect(calls).toEqual([])
  })

  it('trims what is sent and closes', async () => {
    const { calls, onClose, user } = show({ status: 201, body: {} })
    await user.type(field('Name'), '  Acme  ')
    await user.click(save())
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(calls[0].body).toEqual({ name: 'Acme', website: '', industry: '', notes: '' })
  })

  it('keeps the typed text and shows the message when saving fails', async () => {
    const { onClose, user } = show({
      status: 409,
      body: { detail: 'That name is already used', errors: { name: 'That name is already used' } },
    })
    await user.type(field('Name'), 'Acme')
    await user.click(save())
    expect(await screen.findByText('That name is already used')).toBeVisible()
    expect(field('Name')).toHaveValue('Acme')
    expect(onClose).not.toHaveBeenCalled()
  })
})
