// Small coloured labels used across the pages.

import { Tag } from 'antd';
import { useTranslation } from 'react-i18next';

const STATUS_COLORS = {
  active: 'green',
  available: 'green',
  accepted: 'blue',
  in_progress: 'processing',
  completed: 'cyan',
  pending: 'gold',
  past_due: 'orange',
  sold: 'default',
  reunited: 'cyan',
  adopted: 'cyan',
  approved: 'green',
  declined: 'red',
  rejected: 'red',
  cancelled: 'default',
  canceled: 'default',
  suspended: 'red',
  reactivated: 'green',
  incomplete: 'orange',
  unpaid: 'red',
};

// a status from the database , translated (status.<value>) when a translation exists
export function StatusTag({ value }) {
  const { t } = useTranslation();
  if (!value) return <Tag>{t('status.none')}</Tag>;
  return <Tag color={STATUS_COLORS[value] || 'default'}>{t(`status.${value}`, { defaultValue: value })}</Tag>;
}

export function HiddenTag({ hidden }) {
  const { t } = useTranslation();
  return hidden ? <Tag color="red">{t('common.hidden')}</Tag> : null;
}

export function SpeciesText({ value }) {
  const { t } = useTranslation();
  return value ? t(`species.${value}`, { defaultValue: value }) : '—';
}
