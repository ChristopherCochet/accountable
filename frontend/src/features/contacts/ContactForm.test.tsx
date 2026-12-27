import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { fakeApi, renderWithApp } from '../../testUtils'
import { ContactForm } from './ContactForm'

async function show(reply?: { status: number; body: unknown }) {
  const calls = fakeApi({
    'GET /api/organizations': { body: [{ id: 7, name: 'Acme' }] },
    ...(reply ? { 'POST /api/contacts': reply } : {}),
  })
  const onClose = vi.fn()
  const user = renderWithApp(<ContactForm onClose={onClose} />)
  await screen.findByRole('button', { name: 'Save' })
  const posts = () => calls.filter((call) => call.key.startsWith('POST'))
  return { user, onClose, posts }
}

const field = (name: string) => screen.getByLabelText(name)
const save = () => screen.getByRole('button', { name: 'Save' })

describe('ContactForm', () => {
  it('needs a name and an organization, and checks the email', async () => {
    const { user, posts } = await show()
    await user.type(field('Name'), '  ')
    await user.type(field('Email'), 'nope')
    await user.click(save())
    expect(await screen.findByText('Enter a name')).toBeVisible()
    expect(screen.getByText('Choose an organization')).toBeVisible()
    expect(screen.getByText('Enter a valid email address')).toBeVisible()
    expect(posts()).toEqual([])
  })

  it('starts as a lead and sends trimmed text', async () => {
    const { user, posts, onClose } = await show({ status: 201, body: {} })
    await user.type(field('Name'), ' Ada ')
    await user.selectOptions(field('Organization'), 'Acme')
    await user.click(save())
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(posts()[0].body).toMatchObject({ name: 'Ada', organization_id: 7, status: 'lead' })
  })

  it('keeps the typed text when saving fails', async () => {
    const { user, onClose } = await show({ status: 500, body: { detail: 'Could not save' } })
    await user.type(field('Name'), 'Ada')
    await user.selectOptions(field('Organization'), 'Acme')
    await user.click(save())
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save')
    expect(field('Name')).toHaveValue('Ada')
    expect(onClose).not.toHaveBeenCalled()
  })
})
