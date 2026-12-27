import type { ColumnDef } from '@tanstack/react-table'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { DataTable } from './DataTable'

interface Row {
  id: number
  name: string
  value: number
  date: string
}

const rows: Row[] = [
  { id: 1, name: 'Bravo', value: 900, date: '2027-01-02' },
  { id: 2, name: 'alpha', value: 10000, date: '2026-03-01' },
  { id: 3, name: 'Charlie', value: 50, date: '2026-11-30' },
]

const columns: ColumnDef<Row>[] = [
  { accessorKey: 'name', header: 'Name' },
  {
    accessorKey: 'value',
    header: 'Value',
    meta: { search: (row) => row.value.toLocaleString('en-US') },
  },
  { accessorKey: 'date', header: 'Date' },
]

function show(data = rows, onAdd = vi.fn()) {
  render(
    <MemoryRouter>
      <DataTable
        columns={columns}
        rows={data}
        noun="things"
        addLabel="Add thing"
        onAdd={onAdd}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        rowName={(row) => row.name}
        rowHref={(row) => `/things/${row.id}`}
      />
    </MemoryRouter>,
  )
  return userEvent.setup()
}

const names = () =>
  screen
    .queryAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent)

describe('DataTable', () => {
  it('searches across the columns, including money as shown', async () => {
    const user = show()
    await user.type(screen.getByRole('searchbox'), 'ALP')
    expect(names()).toEqual(['alpha'])
    await user.clear(screen.getByRole('searchbox'))
    await user.type(screen.getByRole('searchbox'), '10,000')
    expect(names()).toEqual(['alpha'])
    await user.clear(screen.getByRole('searchbox'))
    await user.type(screen.getByRole('searchbox'), 'zzz')
    expect(screen.getByText('No things match.')).toBeVisible()
  })

  it.each([
    ['Name', ['alpha', 'Bravo', 'Charlie']],
    ['Value', ['Charlie', 'Bravo', 'alpha']],
    ['Date', ['alpha', 'Charlie', 'Bravo']],
  ])('sorts by %s, then reverses', async (heading, ascending) => {
    const user = show()
    await user.click(screen.getByRole('button', { name: heading }))
    expect(names()).toEqual(ascending)
    await user.click(screen.getByRole('button', { name: heading }))
    expect(names()).toEqual([...ascending].reverse())
  })

  it('offers to add when there is nothing yet', async () => {
    const onAdd = vi.fn()
    const user = show([], onAdd)
    expect(screen.getByText('No things yet.')).toBeVisible()
    await user.click(screen.getAllByRole('button', { name: 'Add thing' })[1])
    expect(onAdd).toHaveBeenCalled()
  })
})
