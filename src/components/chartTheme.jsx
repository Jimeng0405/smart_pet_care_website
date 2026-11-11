// Shared chart look for every Recharts chart : one colour-blind-checked palette (light + dark steps),
// quiet grid / axes and one tooltip style , so all charts read as one set.

import { theme } from 'antd';
import { useThemeMode } from '../theme/ThemeContext';

// categorical slots , fixed order (checked for colour-blind separation in both modes)
const PALETTE = {
  light: {
    blue: '#2a78d6',
    orange: '#eb6834',
    aqua: '#1baf7a',
    yellow: '#eda100',
    magenta: '#e87ba4',
    violet: '#6250d6',
    red: '#e34948',
    grid: '#e9e8e3',
    axis: '#c3c2b7',
  },
  dark: {
    blue: '#3987e5',
    orange: '#d95926',
    aqua: '#199e70',
    yellow: '#c98500',
    magenta: '#d55181',
    violet: '#9085e9',
    red: '#e66767',
    grid: '#2c2c2a',
    axis: '#3a3a37',
  },
};

// a booking status always gets the same colour , whatever else is in the chart
const STATUS_HUE = {
  pending: 'yellow',
  accepted: 'blue',
  in_progress: 'violet',
  completed: 'aqua',
  declined: 'orange',
  rejected: 'orange',
  cancelled: 'red',
  canceled: 'red',
};
const FALLBACK_HUES = ['magenta', 'blue', 'aqua', 'violet'];

export function useChartTheme() {
  const { token } = theme.useToken();
  const mode = useThemeMode()?.mode === 'dark' ? 'dark' : 'light';
  const c = PALETTE[mode];

  const tick = { fill: token.colorTextTertiary, fontSize: 12 };

  return {
    mode,
    colors: c,
    surface: token.colorBgContainer,
    statusColor: (status, i = 0) => c[STATUS_HUE[status] || FALLBACK_HUES[i % FALLBACK_HUES.length]],
    grid: { stroke: c.grid, strokeDasharray: '0', vertical: false },
    gridVertical: { stroke: c.grid, strokeDasharray: '0', horizontal: false },
    xAxis: { tick, axisLine: { stroke: c.axis }, tickLine: false, tickMargin: 8 },
    yAxis: { tick, axisLine: false, tickLine: false, tickMargin: 8, width: 40 },
    tooltip: {
      contentStyle: {
        background: token.colorBgElevated,
        border: `1px solid ${token.colorBorderSecondary}`,
        borderRadius: 8,
        boxShadow: token.boxShadowSecondary,
        color: token.colorText,
        padding: '8px 12px',
      },
      labelStyle: { color: token.colorTextSecondary, marginBottom: 4, fontWeight: 500 },
      itemStyle: { color: token.colorText, padding: 0 },
      cursor: { fill: token.colorFillTertiary },
    },
    legend: {
      iconType: 'circle',
      iconSize: 8,
      wrapperStyle: { fontSize: 12, color: token.colorTextSecondary, paddingTop: 8 },
      formatter: (value) => <span style={{ color: token.colorTextSecondary }}>{value}</span>,
    },
  };
}
