import { useCallback, useEffect, useState } from 'react'
import { TrendingUp, TrendingDown, Wallet, Activity, Sparkles } from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { StatCard } from '@/components/ui/stat-card'
import { LoadingScreen } from '@/components/ui/loading-screen'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatCurrency, formatDate, todayISO, startOfMonthISO } from '@/lib/utils'
import type { Purchase, Sale } from '@/types'

interface Summary {
  total_sales: number
  total_purchases: number
  sales_count: number
  purchases_count: number
}

interface DailyTotal {
  day: string
  sales_total: number
  purchases_total: number
}

interface RecentActivity {
  id: string
  type: 'sale' | 'purchase'
  party: string
  amount: number
  date: string
}

const chartTooltipStyle = {
  backgroundColor: '#fffdf8',
  border: '1px solid #ebd9b8',
  borderRadius: '12px',
  boxShadow: '0 8px 24px rgba(153, 101, 21, 0.1)',
}

export function Dashboard() {
  const { canManagePurchases, profile } = useAuth()
  const [loading, setLoading] = useState(true)
  const [todaySummary, setTodaySummary] = useState<Summary | null>(null)
  const [monthSummary, setMonthSummary] = useState<Summary | null>(null)
  const [dailyTotals, setDailyTotals] = useState<DailyTotal[]>([])
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    const today = todayISO()
    const monthStart = startOfMonthISO()

    const [todayRes, monthRes, dailyRes, salesRes, purchasesRes] = await Promise.all([
      supabase.rpc('get_dashboard_summary', { p_start_date: today, p_end_date: today }),
      supabase.rpc('get_dashboard_summary', { p_start_date: monthStart, p_end_date: today }),
      supabase.rpc('get_daily_totals', { p_days: 7 }),
      supabase.from('sales').select('*').order('created_at', { ascending: false }).limit(5),
      canManagePurchases
        ? supabase.from('purchases').select('*').order('created_at', { ascending: false }).limit(5)
        : Promise.resolve({ data: [] as Purchase[], error: null }),
    ])

    if (todayRes.data?.[0]) setTodaySummary(todayRes.data[0] as Summary)
    if (monthRes.data?.[0]) setMonthSummary(monthRes.data[0] as Summary)
    if (dailyRes.data) setDailyTotals(dailyRes.data as DailyTotal[])

    const activity: RecentActivity[] = []
    for (const s of (salesRes.data ?? []) as Sale[]) {
      activity.push({
        id: s.id,
        type: 'sale',
        party: s.customer_name,
        amount: Number(s.amount),
        date: s.transaction_date,
      })
    }
    for (const p of (purchasesRes.data ?? []) as Purchase[]) {
      activity.push({
        id: p.id,
        type: 'purchase',
        party: p.vendor_name,
        amount: Number(p.amount),
        date: p.transaction_date,
      })
    }
    activity.sort((a, b) => b.date.localeCompare(a.date))
    setRecentActivity(activity.slice(0, 10))
    setLoading(false)
  }, [canManagePurchases])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  if (loading) return <LoadingScreen message="Loading dashboard" />

  const todaySales = Number(todaySummary?.total_sales ?? 0)
  const todayPurchases = Number(todaySummary?.total_purchases ?? 0)
  const todayNet = todaySales - todayPurchases
  const monthSales = Number(monthSummary?.total_sales ?? 0)
  const monthPurchases = Number(monthSummary?.total_purchases ?? 0)
  const monthNet = monthSales - monthPurchases

  const chartData = dailyTotals.map((d) => ({
    date: formatDate(d.day).split(',')[0],
    Sales: Number(d.sales_total),
    Purchases: canManagePurchases ? Number(d.purchases_total) : 0,
  }))

  const firstName = profile?.full_name?.split(' ')[0] ?? 'there'

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Hero banner */}
      <div className="luxury-card relative overflow-hidden p-6 sm:p-8 animate-fade-up">
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[var(--color-gold)]/10 blur-3xl" />
        <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-[var(--color-gold)]/5 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--color-gold)]" />
              <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-gold-dark)]">
                Overview
              </span>
            </div>
            <h1 className="font-brand text-2xl font-semibold tracking-wide sm:text-3xl">
              Welcome, {firstName}
            </h1>
            <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
              Here&apos;s your business snapshot for today
            </p>
          </div>
          <div className="rounded-xl bg-[var(--color-accent)] px-5 py-3 text-center ring-1 ring-[var(--color-border)]">
            <p className="text-xs uppercase tracking-wider text-[var(--color-muted-foreground)]">Today&apos;s Net</p>
            <p className="font-brand text-xl font-bold gold-gradient-text">
              {formatCurrency(canManagePurchases ? todayNet : todaySales)}
            </p>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Today's Sales"
          value={formatCurrency(todaySales)}
          subtitle={`${todaySummary?.sales_count ?? 0} transactions`}
          icon={TrendingUp}
          trend="up"
          className="animate-fade-up-delay-1"
        />
        {canManagePurchases && (
          <StatCard
            title="Today's Purchases"
            value={formatCurrency(todayPurchases)}
            subtitle={`${todaySummary?.purchases_count ?? 0} transactions`}
            icon={TrendingDown}
            trend="down"
            className="animate-fade-up-delay-2"
          />
        )}
        <StatCard
          title={canManagePurchases ? "Today's Net" : "Today's Total"}
          value={formatCurrency(canManagePurchases ? todayNet : todaySales)}
          subtitle="Sales minus purchases"
          icon={Wallet}
          trend={todayNet >= 0 ? 'up' : 'down'}
          className="animate-fade-up-delay-3"
        />
        <StatCard
          title="Month to Date"
          value={formatCurrency(canManagePurchases ? monthNet : monthSales)}
          subtitle={`${monthSummary?.sales_count ?? 0} sales${canManagePurchases ? ` · ${monthSummary?.purchases_count ?? 0} purchases` : ''}`}
          icon={Activity}
          trend={monthNet >= 0 ? 'up' : 'down'}
          className="animate-fade-up-delay-4"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        {/* Chart */}
        <Card className="xl:col-span-3 animate-fade-up">
          <CardHeader>
            <CardTitle>Last 7 Days</CardTitle>
            <CardDescription>Sales vs purchases performance</CardDescription>
          </CardHeader>
          <CardContent>
            {chartData.length === 0 ? (
              <div className="flex h-[300px] items-center justify-center text-[var(--color-muted-foreground)]">
                No data yet — add your first transaction
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ebd9b8" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#996515' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#996515' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${v / 1000}k` : v}`} />
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} contentStyle={chartTooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12, color: '#996515' }} />
                  <Bar dataKey="Sales" fill="#D4AF37" radius={[6, 6, 0, 0]} maxBarSize={40} />
                  {canManagePurchases && (
                    <Bar dataKey="Purchases" fill="#996515" radius={[6, 6, 0, 0]} maxBarSize={40} />
                  )}
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Quick activity */}
        <Card className="xl:col-span-2 animate-fade-up">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest transactions</CardDescription>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <p className="py-12 text-center text-sm text-[var(--color-muted-foreground)]">No activity yet</p>
            ) : (
              <div className="space-y-3">
                {recentActivity.slice(0, 6).map((item) => (
                  <div
                    key={`${item.type}-${item.id}`}
                    className="flex items-center justify-between rounded-xl bg-[var(--color-accent)]/50 px-4 py-3 ring-1 ring-[var(--color-border)]/60"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant={item.type === 'sale' ? 'sale' : 'purchase'}>
                          {item.type === 'sale' ? 'Sale' : 'Buy'}
                        </Badge>
                        <span className="truncate text-sm font-medium">{item.party}</span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">{formatDate(item.date)}</p>
                    </div>
                    <span className="ml-3 shrink-0 font-brand text-sm font-semibold text-[var(--color-gold-dark)]">
                      {formatCurrency(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Full activity table */}
      {recentActivity.length > 0 && (
        <Card className="animate-fade-up">
          <CardHeader>
            <CardTitle>All Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Party</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentActivity.map((item) => (
                  <TableRow key={`${item.type}-${item.id}-table`}>
                    <TableCell>
                      <Badge variant={item.type === 'sale' ? 'sale' : 'purchase'}>
                        {item.type === 'sale' ? 'Sale' : 'Purchase'}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{item.party}</TableCell>
                    <TableCell>{formatDate(item.date)}</TableCell>
                    <TableCell className="text-right font-brand font-semibold">{formatCurrency(item.amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
