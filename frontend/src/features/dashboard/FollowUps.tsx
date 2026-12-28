import { Link } from 'react-router'
import type { Activity } from '../../api/types'
import { formatDate, toIsoDate } from '../../format'
import { useFollowUpDone } from '../activities/hooks'
import { aboutPath } from './aboutPath'
import { ScrollList } from './ScrollList'

export function FollowUps({ items, overdue }: { items: Activity[]; overdue: number }) {
  const done = useFollowUpDone()
  const today = toIsoDate(new Date())

  return (
    <section className="panel" aria-label="Follow-ups">
      <h2 className="flex items-center gap-2">
        Follow-ups
        {overdue > 0 && <span className="badge-alert">{overdue} overdue</span>}
      </h2>
      {items.length === 0 && <p className="mt-2 text-quiet">Nothing to follow up.</p>}
      <ScrollList label="Follow-up list">
        {items.map((item) => {
          const late = item.follow_up_date! < today
          return (
            <li key={item.id} className="grid grid-cols-[104px_1fr_auto] items-center gap-3 py-2">
              <span className={`num ${late ? 'font-semibold text-alert' : 'text-quiet'}`}>
                {formatDate(item.follow_up_date!)}
              </span>
              <div className="min-w-0">
                <p className="font-semibold break-words">
                  {late && <span className="badge-alert mr-2">Overdue</span>}
                  {item.description}
                </p>
                <p className="text-quiet">
                  <Link className="hover:underline" to={aboutPath(item)}>
                    {item.about_name}
                  </Link>
                  , {item.organization_name}
                </p>
              </div>
              <button
                type="button"
                className="btn"
                aria-label={`Mark done: ${item.description}`}
                disabled={done.isPending && done.variables?.id === item.id}
                onClick={() => done.mutate({ id: item.id, done: true })}
              >
                Done
              </button>
            </li>
          )
        })}
      </ScrollList>
    </section>
  )
}
