// A5 : sitters -> subscription status , period end , rating , hidden.

import { Link } from 'react-router-dom';
import { Avatar, Input, Rate, Select, Table, Tag } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import useRemoteTable from '../components/useRemoteTable';
import ExportButtons from '../components/ExportButtons';
import { HiddenTag, StatusTag } from '../components/Tags';
import { fmtDate } from '../utils/format';

const SUBSCRIPTIONS = ['active', 'past_due', 'canceled', 'incomplete', 'unpaid', 'none'];

export default function SittersPage() {
  const { t } = useTranslation();
  const { setFilter, tableProps, fetchAll } = useRemoteTable('/sitters');

  const columns = [
    {
      title: t('common.name'),
      key: 'name',
      render: (_, s) => (
        <Link to={`/sitters/${s.id}`} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Avatar size="small" src={s.avatar} icon={<UserOutlined />} />
          {s.name || s.email}
        </Link>
      ),
    },
    { title: t('sitters.area'), dataIndex: 'service_area', render: (v) => v || '—' },
    {
      title: t('sitters.subscription'),
      key: 'sub',
      render: (_, s) => (
        <>
          <StatusTag value={s.subscription_status} />
          {s.subscription_cancel_at_period_end && <Tag color="orange">{t('sitters.cancelsAtEnd')}</Tag>}
        </>
      ),
    },
    { title: t('sitters.periodEnd'), dataIndex: 'subscription_period_end', render: fmtDate },
    {
      title: t('sitters.listed'),
      key: 'listed',
      render: (_, s) => (
        <>
          {s.listed && !s.hidden ? <Tag color="green">{t('common.yes')}</Tag> : <Tag>{t('common.no')}</Tag>}
          <HiddenTag hidden={s.hidden} />
        </>
      ),
    },
    {
      title: t('sitters.rating'),
      key: 'rating',
      render: (_, s) =>
        s.review_count ? (
          <span>
            <Rate disabled allowHalf value={s.rating} style={{ fontSize: 12 }} /> {s.rating} ({s.review_count})
          </span>
        ) : (
          '—'
        ),
    },
    { title: t('common.created'), dataIndex: 'created_at', render: fmtDate },
  ];

  const csvColumns = [
    { title: 'ID', key: 'id' },
    { title: t('common.name'), key: 'name' },
    { title: t('users.email'), key: 'email' },
    { title: t('sitters.area'), key: 'service_area' },
    { title: t('sitters.subscription'), key: 'subscription_status' },
    { title: t('sitters.periodEnd'), key: 'subscription_period_end', value: (s) => fmtDate(s.subscription_period_end) },
    { title: t('sitters.rating'), key: 'rating' },
    { title: t('sitters.reviews'), key: 'review_count' },
    { title: t('common.hidden'), key: 'hidden' },
  ];

  return (
    <div id="sitters-page">
      <div className="page-header">
        <h2>{t('menu.sitters')}</h2>
        <ExportButtons filename="sitters" columns={csvColumns} getRows={fetchAll} printId="sitters-page" />
      </div>
      <div className="filters no-print">
        <Input.Search allowClear placeholder={t('sitters.searchPlaceholder')} onSearch={(v) => setFilter('q', v)} style={{ width: 260 }} />
        <Select
          allowClear
          placeholder={t('sitters.subscription')}
          style={{ width: 170 }}
          onChange={(v) => setFilter('subscription', v)}
          options={SUBSCRIPTIONS.map((s) => ({ value: s, label: t(`status.${s}`) }))}
        />
        <Select
          allowClear
          placeholder={t('common.visibility')}
          style={{ width: 150 }}
          onChange={(v) => setFilter('hidden', v)}
          options={[
            { value: 'false', label: t('common.visible') },
            { value: 'true', label: t('common.hidden') },
          ]}
        />
      </div>
      <Table columns={columns} {...tableProps} />
    </div>
  );
}
