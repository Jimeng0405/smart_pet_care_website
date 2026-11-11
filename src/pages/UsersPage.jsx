// A3 : user list -> search , filter by role / login method / status / registration date.

import { Link } from 'react-router-dom';
import { Avatar, DatePicker, Input, Select, Table, Tag } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import useRemoteTable from '../components/useRemoteTable';
import ExportButtons from '../components/ExportButtons';
import { StatusTag } from '../components/Tags';
import { fmtDate, fmtDateTime, LOGIN_TYPES } from '../utils/format';

export default function UsersPage() {
  const { t } = useTranslation();
  const { setFilter, tableProps, fetchAll } = useRemoteTable('/users');

  // a user can hold several roles at once : pet owner (has pets) + sitter + admin.
  // fall back to pet owner when no other role applies.
  const roles = (u) => {
    const r = [
      u.pet_count > 0 && t('users.roles.user'),
      u.is_sitter && t('users.roles.sitter'),
      u.is_admin && t('users.roles.admin'),
    ].filter(Boolean);
    return r.length ? r : [t('users.roles.user')];
  };

  const columns = [
    {
      title: t('common.name'),
      key: 'name',
      render: (_, u) => (
        <Link to={`/users/${u.id}`} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Avatar size="small" src={u.avatar} icon={<UserOutlined />} />
          {u.name || t('common.noName')}
        </Link>
      ),
    },
    { title: t('users.email'), dataIndex: 'email', render: (v) => v || '—' },
    { title: t('users.phone'), dataIndex: 'phone', render: (v) => v || '—' },
    {
      title: t('users.loginMethod'),
      dataIndex: 'login_type',
      render: (v) => t(`users.login.${LOGIN_TYPES[v]}`, { defaultValue: '—' }),
    },
    {
      title: t('users.role'),
      key: 'role',
      render: (_, u) => {
        return roles(u).map((x) => <Tag key={x}>{x}</Tag>);
      },
    },
    { title: t('pets.title'), dataIndex: 'pet_count' },
    { title: t('common.status'), dataIndex: 'suspended', render: (v) => <StatusTag value={v ? 'suspended' : 'active'} /> },
    { title: t('users.registered'), dataIndex: 'created_at', render: fmtDate },
    { title: t('users.lastLogin'), dataIndex: 'last_login_at', render: fmtDateTime },
  ];

  const csvColumns = [
    { title: 'ID', key: 'id' },
    { title: t('common.name'), key: 'name' },
    { title: t('users.email'), key: 'email' },
    { title: t('users.phone'), key: 'phone' },
    { title: t('users.loginMethod'), key: 'login_type', value: (u) => LOGIN_TYPES[u.login_type] },
    { title: t('users.role'), key: 'role', value: (u) => roles(u).join(', ') },
    { title: t('common.status'), key: 'suspended', value: (u) => (u.suspended ? 'suspended' : 'active') },
    { title: t('users.registered'), key: 'created_at', value: (u) => fmtDateTime(u.created_at) },
  ];

  return (
    <div id="users-page">
      <div className="page-header">
        <h2>{t('menu.users')}</h2>
        <ExportButtons filename="users" columns={csvColumns} getRows={fetchAll} printId="users-page" />
      </div>
      <div className="filters no-print">
        <Input.Search
          allowClear
          placeholder={t('users.searchPlaceholder')}
          onSearch={(v) => setFilter('q', v)}
          style={{ width: 260 }}
        />
        <Select
          allowClear
          placeholder={t('users.role')}
          style={{ width: 140 }}
          onChange={(v) => setFilter('role', v)}
          options={['user', 'sitter', 'admin'].map((r) => ({ value: r, label: t(`users.roles.${r}`) }))}
        />
        <Select
          allowClear
          placeholder={t('users.loginMethod')}
          style={{ width: 150 }}
          onChange={(v) => setFilter('login_type', v)}
          options={Object.entries(LOGIN_TYPES).map(([k, v]) => ({ value: k, label: t(`users.login.${v}`) }))}
        />
        <Select
          allowClear
          placeholder={t('common.status')}
          style={{ width: 140 }}
          onChange={(v) => setFilter('status', v)}
          options={['active', 'suspended'].map((s) => ({ value: s, label: t(`status.${s}`) }))}
        />
        <DatePicker.RangePicker
          placeholder={[t('users.registeredFrom'), t('users.registeredTo')]}
          onChange={(v) => {
            setFilter('from', v ? v[0].format('YYYY-MM-DD') : undefined);
            setFilter('to', v ? v[1].format('YYYY-MM-DD') : undefined);
          }}
        />
      </div>
      <Table columns={columns} {...tableProps} />
    </div>
  );
}
