// A2 : dashboard -> totals right now + charts for a date range , each exportable (CSV / print).

import { useCallback, useEffect, useState } from 'react';
import { App, Card, DatePicker, Skeleton, Statistic, theme } from 'antd';
import {
  Bar,
  BarChart,
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Label,
  Pie,
  PieChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import ExportButtons from '../components/ExportButtons';
import { useChartTheme } from '../components/chartTheme';

const CARD_KEYS = [
  'total_users',
  'active_sitters',
  'pets',
  'active_listings',
  'sitter_bookings',
  'open_lost_posts',
  'available_adoptions',
  'pending_applications',
];

function ChartCard({ id, title, csv, children }) {
  return (
    <Card
      id={id}
      title={title}
      extra={<ExportButtons size="small" filename={id} columns={csv.columns} getRows={() => csv.rows} printId={id} />}
    >
      <div style={{ height: 300 }}>{children}</div>
    </Card>
  );
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { token } = theme.useToken();
  const [range, setRange] = useState([dayjs().subtract(29, 'day'), dayjs()]);
  const [stats, setStats] = useState(null);

  const load = useCallback(async () => {
    try {
      setStats(
        await api.get('/stats', { from: range[0].format('YYYY-MM-DD'), to: range[1].format('YYYY-MM-DD') }),
      );
    } catch (err) {
      message.error(err.message);
    }
  }, [range, message]);

  useEffect(() => {
    load();
  }, [load]);

  const ct = useChartTheme();
  const statusRows = (stats?.sitter_bookings_by_status || []).map((r, i) => ({
    ...r,
    label: t(`status.${r.status}`, { defaultValue: r.status }),
    color: ct.statusColor(r.status, i),
  }));
  const bookingTotal = statusRows.reduce((sum, r) => sum + Number(r.count || 0), 0);

  return (
    <div id="dashboard">
      <div className="page-header">
        <h2>{t('menu.dashboard')}</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <DatePicker.RangePicker
            className="no-print"
            value={range}
            allowClear={false}
            onChange={(v) => v && setRange(v)}
            presets={[
              { label: t('dashboard.last7'), value: [dayjs().subtract(6, 'day'), dayjs()] },
              { label: t('dashboard.last30'), value: [dayjs().subtract(29, 'day'), dayjs()] },
              { label: t('dashboard.last90'), value: [dayjs().subtract(89, 'day'), dayjs()] },
              { label: t('dashboard.thisYear'), value: [dayjs().startOf('year'), dayjs()] },
            ]}
          />
          <ExportButtons
            filename="dashboard-totals"
            columns={[
              { title: t('common.name'), key: 'label' },
              { title: t('common.count'), key: 'value' },
            ]}
            getRows={() => CARD_KEYS.map((k) => ({ label: t(`dashboard.cards.${k}`), value: stats?.cards[k] }))}
            printId="dashboard"
          />
        </div>
      </div>

      {!stats ? (
        <Skeleton active />
      ) : (
        <>
          <div className="stat-grid">
            {CARD_KEYS.map((k) => (
              <Card key={k} size="small">
                <Statistic title={t(`dashboard.cards.${k}`)} value={stats.cards[k]} />
              </Card>
            ))}
          </div>

          <div className="chart-grid">
            <ChartCard
              id="new-users-per-week"
              title={t('dashboard.charts.newUsers')}
              csv={{
                columns: [
                  { title: t('dashboard.weekOf'), key: 'week' },
                  { title: t('common.count'), key: 'count' },
                ],
                rows: stats.new_users_per_week,
              }}
            >
              <ResponsiveContainer>
                <BarChart data={stats.new_users_per_week} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barCategoryGap="28%">
                  <CartesianGrid {...ct.grid} />
                  <XAxis dataKey="week" {...ct.xAxis} tickFormatter={(v) => dayjs(v).format('MM-DD')} />
                  <YAxis allowDecimals={false} {...ct.yAxis} />
                  <Tooltip {...ct.tooltip} labelFormatter={(v) => `${t('dashboard.weekOf')} ${dayjs(v).format('YYYY-MM-DD')}`} />
                  <Bar
                    dataKey="count"
                    name={t('dashboard.charts.newUsers')}
                    fill={ct.colors.blue}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={40}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              id="sitter-bookings-by-status"
              title={t('dashboard.charts.bookingsByStatus')}
              csv={{
                columns: [
                  { title: t('common.status'), key: 'label' },
                  { title: t('common.count'), key: 'count' },
                ],
                rows: statusRows,
              }}
            >
              {statusRows.length === 0 ? (
                <div style={{ textAlign: 'center', paddingTop: 120, opacity: 0.6 }}>{t('common.noData')}</div>
              ) : (
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={statusRows}
                      dataKey="count"
                      nameKey="label"
                      innerRadius="58%"
                      outerRadius="82%"
                      paddingAngle={statusRows.length > 1 ? 1 : 0}
                      cornerRadius={4}
                      stroke={ct.surface}
                      strokeWidth={2}
                    >
                      {statusRows.map((r) => (
                        <Cell key={r.status} fill={r.color} />
                      ))}
                      <Label
                        position="center"
                        content={({ viewBox }) => (
                          <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="central">
                            <tspan x={viewBox.cx} dy="-0.5em" fontSize={26} fontWeight={600} fill={token.colorText}>
                              {bookingTotal}
                            </tspan>
                            <tspan x={viewBox.cx} dy="1.6em" fontSize={12} fill={token.colorTextTertiary}>
                              {t('common.total')}
                            </tspan>
                          </text>
                        )}
                      />
                    </Pie>
                    <Tooltip
                      {...ct.tooltip}
                      formatter={(v, name) => [`${v} (${bookingTotal ? Math.round((v / bookingTotal) * 100) : 0}%)`, name]}
                    />
                    <Legend
                      {...ct.legend}
                      layout="vertical"
                      align="right"
                      verticalAlign="middle"
                      formatter={(value, entry) => (
                        <span style={{ color: token.colorTextSecondary }}>
                          {value} <strong style={{ color: token.colorText, fontWeight: 600 }}>{entry.payload.count}</strong>
                        </span>
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            <ChartCard
              id="listings-per-category"
              title={t('dashboard.charts.listingsPerCategory')}
              csv={{
                columns: [
                  { title: t('market.category'), key: 'name' },
                  { title: t('common.count'), key: 'count' },
                ],
                rows: stats.listings_per_category,
              }}
            >
              <ResponsiveContainer>
                <BarChart
                  data={stats.listings_per_category}
                  layout="vertical"
                  margin={{ top: 8, right: 32, left: 8, bottom: 0 }}
                  barCategoryGap="28%"
                >
                  <CartesianGrid {...ct.gridVertical} />
                  <XAxis type="number" allowDecimals={false} {...ct.xAxis} axisLine={false} />
                  <YAxis type="category" dataKey="name" {...ct.yAxis} axisLine={{ stroke: ct.colors.axis }} width={120} />
                  <Tooltip {...ct.tooltip} />
                  <Bar
                    dataKey="count"
                    name={t('dashboard.charts.listingsPerCategory')}
                    fill={ct.colors.aqua}
                    radius={[0, 4, 4, 0]}
                    maxBarSize={28}
                    label={{ position: 'right', fill: token.colorTextSecondary, fontSize: 12 }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              id="ai-questions-per-day"
              title={t('dashboard.charts.aiPerDay')}
              csv={{
                columns: [
                  { title: t('common.date'), key: 'day' },
                  { title: t('common.count'), key: 'count' },
                ],
                rows: stats.ai_questions_per_day,
              }}
            >
              <ResponsiveContainer>
                <AreaChart data={stats.ai_questions_per_day} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ai-area-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={ct.colors.violet} stopOpacity={0.28} />
                      <stop offset="100%" stopColor={ct.colors.violet} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid {...ct.grid} />
                  <XAxis dataKey="day" {...ct.xAxis} minTickGap={16} tickFormatter={(v) => dayjs(v).format('MM-DD')} />
                  <YAxis allowDecimals={false} {...ct.yAxis} />
                  <Tooltip
                    {...ct.tooltip}
                    cursor={{ stroke: ct.colors.axis, strokeWidth: 1 }}
                    labelFormatter={(v) => dayjs(v).format('YYYY-MM-DD')}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name={t('dashboard.charts.aiPerDay')}
                    stroke={ct.colors.violet}
                    strokeWidth={2}
                    fill="url(#ai-area-fill)"
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: ct.surface }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}
