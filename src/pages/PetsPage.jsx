// A4 : all pets -> search by pet name , species , owner name.

import { Link } from 'react-router-dom';
import { Avatar, Input, Select, Table, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import useRemoteTable from '../components/useRemoteTable';
import ExportButtons from '../components/ExportButtons';
import { SpeciesText } from '../components/Tags';
import { fmtDate, SPECIES } from '../utils/format';

export default function PetsPage() {
  const { t } = useTranslation();
  const { setFilter, tableProps, fetchAll } = useRemoteTable('/pets');

  const columns = [
    {
      title: t('common.name'),
      dataIndex: 'name',
      render: (v, p) => (
        <Link to={`/pets/${p.id}`} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Avatar size="small" src={p.photo_url}>{v?.[0]}</Avatar>
          {v}
        </Link>
      ),
    },
    { title: t('pets.species'), dataIndex: 'species', render: (v) => <SpeciesText value={v} /> },
    { title: t('pets.breed'), dataIndex: 'breed', render: (v) => v || '—' },
    { title: t('pets.gender'), dataIndex: 'gender', render: (v) => t(`pets.genders.${v}`) },
    { title: t('pets.dob'), dataIndex: 'dob', render: (v) => v || '—' },
    {
      title: t('pets.owner'),
      key: 'owner',
      render: (_, p) => <Link to={`/users/${p.user_id}`}>{p.owner_name || p.owner_email}</Link>,
    },
    { title: t('pets.lostMode'), dataIndex: 'lost', render: (v) => (v ? <Tag color="red">{t('pets.lost')}</Tag> : '—') },
    { title: t('common.created'), dataIndex: 'created_at', render: fmtDate },
  ];

  const csvColumns = [
    { title: 'ID', key: 'id' },
    { title: t('common.name'), key: 'name' },
    { title: t('pets.species'), key: 'species' },
    { title: t('pets.breed'), key: 'breed' },
    { title: t('pets.gender'), key: 'gender' },
    { title: t('pets.dob'), key: 'dob' },
    { title: t('pets.weight'), key: 'weight_kg' },
    { title: t('pets.qrId'), key: 'qr_id' },
    { title: t('pets.owner'), key: 'owner_name' },
    { title: t('users.email'), key: 'owner_email' },
  ];

  return (
    <div id="pets-page">
      <div className="page-header">
        <h2>{t('pets.title')}</h2>
        <ExportButtons filename="pets" columns={csvColumns} getRows={fetchAll} printId="pets-page" />
      </div>
      <div className="filters no-print">
        <Input.Search allowClear placeholder={t('pets.searchPlaceholder')} onSearch={(v) => setFilter('q', v)} style={{ width: 240 }} />
        <Select
          allowClear
          placeholder={t('pets.species')}
          style={{ width: 140 }}
          onChange={(v) => setFilter('species', v)}
          options={SPECIES.map((s) => ({ value: s, label: t(`species.${s}`) }))}
        />
        <Input.Search allowClear placeholder={t('pets.ownerPlaceholder')} onSearch={(v) => setFilter('owner', v)} style={{ width: 240 }} />
      </div>
      <Table columns={columns} {...tableProps} />
    </div>
  );
}
