import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { fakeApi, renderWithApp } from '../../testUtils'
import { ActivityForm } from './ActivityForm'

function show(reply = { status: 201, body: {} as unknown }) {
  const calls = fakeApi({ 'POST /api/activities': reply })
  const onClose = vi.fn()
  const user = renderWithApp(<ActivityForm record={{ deal_id: 4 }} onClose={onClose} />)
  return { calls, onClose, user }
}

const field = (name: string) => screen.getByLabelText(name)
const save = () => screen.getByRole('button', { name: 'Save' })

describe('ActivityForm', () => {
  it('needs a description and a time', async () => {
    const { calls, user } = show()
    await user.type(field('Description'), '   ')
    await user.clear(field('When'))
    await user.click(save())
    expect(await screen.findByText('Enter a description')).toBeVisible()
    expect(screen.getByText('Enter when it happened')).toBeVisible()
    expect(calls).toEqual([])
  })

  it('limits the length', async () => {
    const { user } = show()
    await user.click(field('Description'))
    await user.paste('x'.repeat(2001))
    await user.click(save())
    expect(await screen.findByText('Use at most 2000 characters')).toBeVisible()
  })

  it('starts as now and sends trimmed text for the record', async () => {
    const { calls, user, onClose } = show()
    expect(field('When')).not.toHaveValue('')
    await user.type(field('Description'), '  Rang them ')
    await user.click(save())
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(calls[0].body).toMatchObject({
      kind: 'note',
      description: 'Rang them',
      follow_up_date: null,
      deal_id: 4,
    })
  })

  it('keeps the typed text when saving fails', async () => {
    const { user, onClose } = show({ status: 500, body: { detail: 'Could not save' } })
    await user.type(field('Description'), 'Rang them')
    await user.click(save())
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save')
    expect(field('Description')).toHaveValue('Rang them')
    expect(onClose).not.toHaveBeenCalled()
  })
})
