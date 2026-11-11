// A2 : dashboard -> totals right now + charts for a date range , each exportable (CSV / print).

import { useCallback, useEffect, useState } from 'react';
import { App, Card, DatePicker, Skeleton, Statistic, theme } from 'antd';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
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
const PIE_COLORS = ['#1677ff', '#52c41a', '#faad14', '#13c2c2', '#eb2f96', '#722ed1', '#fa541c'];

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

  const axis = { stroke: token.colorTextSecondary, fontSize: 12 };
  const tooltipStyle = { background: token.colorBgElevated, border: `1px solid ${token.colorBorder}`, color: token.colorText };
  const statusRows = (stats?.sitter_bookings_by_status || []).map((r) => ({
    ...r,
    label: t(`status.${r.status}`, { defaultValue: r.status }),
  }));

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
                <BarChart data={stats.new_users_per_week}>
                  <CartesianGrid strokeDasharray="3 3" stroke={token.colorBorderSecondary} />
                  <XAxis dataKey="week" tick={axis} tickFormatter={(v) => dayjs(v).format('MM-DD')} />
                  <YAxis allowDecimals={false} tick={axis} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name={t('dashboard.charts.newUsers')} fill="#1677ff" radius={[4, 4, 0, 0]} />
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
                    <Pie data={statusRows} dataKey="count" nameKey="label" outerRadius={100} label>
                      {statusRows.map((r, i) => (
                        <Cell key={r.status} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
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
                <BarChart data={stats.listings_per_category} layout="vertical" margin={{ left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={token.colorBorderSecondary} />
                  <XAxis type="number" allowDecimals={false} tick={axis} />
                  <YAxis type="category" dataKey="name" tick={axis} width={120} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name={t('dashboard.charts.listingsPerCategory')} fill="#52c41a" radius={[0, 4, 4, 0]} />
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
                <LineChart data={stats.ai_questions_per_day}>
                  <CartesianGrid strokeDasharray="3 3" stroke={token.colorBorderSecondary} />
                  <XAxis dataKey="day" tick={axis} tickFormatter={(v) => dayjs(v).format('MM-DD')} />
                  <YAxis allowDecimals={false} tick={axis} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="count" name={t('dashboard.charts.aiPerDay')} stroke="#722ed1" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}
