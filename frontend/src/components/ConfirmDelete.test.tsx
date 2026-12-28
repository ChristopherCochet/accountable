import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmDelete } from './ConfirmDelete'

function show() {
  const onConfirm = vi.fn()
  const onCancel = vi.fn()
  render(
    <ConfirmDelete
      name="Acme"
      impact={{ contacts: 4, deals: 1, activities: 23 }}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />,
  )
  return { onConfirm, onCancel, user: userEvent.setup() }
}

describe('ConfirmDelete', () => {
  it('lists what goes with the record', () => {
    show()
    expect(
      screen.getByText('This also deletes 4 contacts, 1 deal and 23 activities.'),
    ).toBeVisible()
  })

  it('deletes nothing on Cancel', async () => {
    const { onConfirm, onCancel, user } = show()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('deletes on Delete', async () => {
    const { onConfirm, user } = show()
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onConfirm).toHaveBeenCalled()
  })
})
