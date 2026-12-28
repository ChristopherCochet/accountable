import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import type { Dashboard } from '../../api/types'
import { LoadError, Loading } from '../../components/Loading'
import { Money } from '../../components/Money'
import { formatDate } from '../../format'
import { FollowUps } from './FollowUps'
import { RecentActivity } from './RecentActivity'
import { River } from './River'
import { TopList } from './TopList'
import { DealsChart, RevenueChart } from './WonCharts'

export function DashboardPage() {
  const dashboard = useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: () => api.get<Dashboard>('/dashboard'),
  })

  if (dashboard.isPending) return <Loading />
  if (dashboard.isError) return <LoadError message={dashboard.error.message} />
  const {
    kpis,
    funnel,
    won_by_month: months,
    follow_ups,
    recent,
    top_deals,
    top_organizations,
  } = dashboard.data

  return (
    <>
      <header className="mb-5 flex flex-wrap items-end gap-x-11 gap-y-3">
        <h1 className="mr-auto">Dashboard</h1>
        <dl className="flex flex-wrap gap-11">
          {(
            [
              ['Open pipeline', kpis.open_value],
              ['Expected revenue', kpis.expected_revenue],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="text-[15px] text-quiet">{label}</dt>
              <dd className="text-3xl font-semibold">
                <Money value={value} />
              </dd>
            </div>
          ))}
        </dl>
      </header>

      <section className="overflow-hidden rounded-[28px] bg-white py-6" aria-label="Pipeline">
        <h2 className="mb-4 px-7">Value reaching each stage</h2>
        <River funnel={funnel} />
      </section>

      <div className="my-8 grid gap-11 px-1 lg:grid-cols-[1.35fr_1fr]">
        <section aria-label="Revenue won" className="min-w-0">
          <h2>Revenue won per month</h2>
          <p className="mb-3 text-[26px] font-semibold">
            <Money value={kpis.won_revenue} />{' '}
            <span className="text-[15px] font-normal text-quiet">this month</span>
          </p>
          <RevenueChart months={months} />
        </section>
        <section aria-label="Deals won" className="min-w-0">
          <h2>Deals won per month</h2>
          <p className="mb-3 text-[26px] font-semibold">
            <span className="num">{kpis.won_count}</span>{' '}
            <span className="text-[15px] font-normal text-quiet">this month</span>
          </p>
          <DealsChart months={months} />
        </section>
      </div>

      <div className="mb-5 grid items-start gap-5 lg:grid-cols-2">
        <TopList
          title="Biggest deals won"
          items={top_deals.map((deal) => ({
            id: deal.id,
            to: `/deals/${deal.id}`,
            name: deal.name,
            detail: `${deal.organization_name}, ${formatDate(deal.close_date)}`,
            value: deal.value,
          }))}
        />
        <TopList
          title="Top 5 organizations"
          items={top_organizations.map((organization) => ({
            id: organization.id,
            to: `/organizations/${organization.id}`,
            name: organization.name,
            detail: `${organization.count} ${organization.count === 1 ? 'deal' : 'deals'} won`,
            value: organization.value,
          }))}
        />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
        <FollowUps items={follow_ups} overdue={kpis.overdue_count} />
        <RecentActivity items={recent} />
      </div>
    </>
  )
}
