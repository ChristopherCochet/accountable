import { Link } from 'react-router'
import type { Activity } from '../../api/types'
import { Icon } from '../../components/icons'
import { formatTimeAgo } from '../../format'
import { KIND_NAMES } from '../activities/kinds'
import { aboutPath } from './aboutPath'
import { ScrollList } from './ScrollList'

export function RecentActivity({ items }: { items: Activity[] }) {
  return (
    <section className="panel" aria-label="Recent activity">
      <h2>Recent activity</h2>
      {items.length === 0 && <p className="mt-2 text-quiet">No activity yet.</p>}
      <ScrollList label="Recent activity list">
        {items.map((item) => (
          <li key={item.id} className="flex gap-3 py-2">
            <span className="mt-0.5 text-quiet" title={KIND_NAMES[item.kind]}>
              <Icon name={item.kind} />
              <span className="sr-only">{KIND_NAMES[item.kind]}</span>
            </span>
            <div className="min-w-0">
              <p className="break-words">{item.description}</p>
              <p className="text-quiet">
                <Link className="hover:underline" to={aboutPath(item)}>
                  {item.about_name}
                </Link>
                , {formatTimeAgo(item.occurred_at)}
              </p>
            </div>
          </li>
        ))}
      </ScrollList>
    </section>
  )
}
