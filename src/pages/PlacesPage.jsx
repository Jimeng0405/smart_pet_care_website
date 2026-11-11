// A7 : vet clinics / pet hotels saved from TomTom -> search , map , mark verified , hide.
// No create / edit : every place comes from the API.

import { useEffect, useState } from 'react';
import { Alert, App, Card, Drawer, Descriptions, Input, Segmented, Select, Space, Switch, Table, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import useRemoteTable from '../components/useRemoteTable';
import ExportButtons from '../components/ExportButtons';
import MapView from '../components/MapView';
import { fmtDateTime } from '../utils/format';

export default function PlacesPage() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { filters, setFilter, tableProps, fetchAll, reload } = useRemoteTable('/places', {}, 50);
  const [view, setView] = useState('table');
  const [mapPlaces, setMapPlaces] = useState([]);
  const [selected, setSelected] = useState(null);

  // the map shows every place matching the filters (up to 1000)
  useEffect(() => {
    if (view !== 'map') return;
    fetchAll().then(setMapPlaces).catch((err) => message.error(err.message));
  }, [view, fetchAll, message]);

  const update = async (place, change) => {
    try {
      const saved = await api.patch(`/places/${place.id}`, change);
      message.success(t('common.saved'));
      if (selected?.id === place.id) setSelected(saved);
      setMapPlaces((list) => list.map((p) => (p.id === saved.id ? saved : p)));
      reload();
    } catch (err) {
      message.error(err.message);
    }
  };

  const columns = [
    { title: t('common.name'), dataIndex: 'name', render: (v, p) => <a onClick={() => setSelected(p)}>{v}</a> },
    { title: t('places.type'), dataIndex: 'type', render: (v) => <Tag color={v === 'vet' ? 'blue' : 'purple'}>{t(`places.types.${v}`)}</Tag> },
    { title: t('places.address'), dataIndex: 'address', render: (v) => v || '—', ellipsis: true },
    { title: t('users.phone'), dataIndex: 'phone', render: (v) => v || '—' },
    {
      title: t('places.verified'),
      dataIndex: 'verified',
      render: (v, p) => <Switch size="small" checked={v} onChange={(verified) => update(p, { verified })} />,
    },
    {
      title: t('common.hidden'),
      dataIndex: 'hidden',
      render: (v, p) => <Switch size="small" checked={v} onChange={(hidden) => update(p, { hidden })} />,
    },
    { title: t('places.fetched'), dataIndex: 'fetched_at', render: fmtDateTime },
  ];

  const csvColumns = [
    { title: 'ID', key: 'id' },
    { title: t('common.name'), key: 'name' },
    { title: t('places.type'), key: 'type' },
    { title: t('places.address'), key: 'address' },
    { title: t('users.phone'), key: 'phone' },
    { title: 'Lat', key: 'lat' },
    { title: 'Lng', key: 'lng' },
    { title: t('places.verified'), key: 'verified' },
    { title: t('common.hidden'), key: 'hidden' },
    { title: 'TomTom ID', key: 'source_id' },
  ];

  return (
    <div id="places-page">
      <div className="page-header">
        <h2>{t('menu.places')}</h2>
        <ExportButtons filename="places" columns={csvColumns} getRows={fetchAll} printId="places-page" />
      </div>
      <Alert type="info" showIcon message={t('places.apiOnly')} style={{ marginBottom: 16 }} className="no-print" />
      <div className="filters no-print">
        <Input.Search allowClear placeholder={t('places.searchPlaceholder')} onSearch={(v) => setFilter('q', v)} style={{ width: 260 }} />
        <Select
          allowClear
          placeholder={t('places.type')}
          style={{ width: 140 }}
          value={filters.type}
          onChange={(v) => setFilter('type', v)}
          options={['vet', 'hotel'].map((v) => ({ value: v, label: t(`places.types.${v}`) }))}
        />
        <Select
          allowClear
          placeholder={t('places.verified')}
          style={{ width: 150 }}
          onChange={(v) => setFilter('verified', v)}
          options={[
            { value: 'true', label: t('places.verified') },
            { value: 'false', label: t('places.notVerified') },
          ]}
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
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: 'table', label: t('common.table') },
            { value: 'map', label: t('common.map') },
          ]}
        />
      </div>
      {view === 'table' ? (
        <Table columns={columns} {...tableProps} />
      ) : (
        <Card>
          <MapView
            height={560}
            markers={mapPlaces.map((p) => ({
              id: p.id,
              lat: p.lat,
              lng: p.lng,
              title: p.name,
              subtitle: t(`places.types.${p.type}`),
              color: p.hidden ? '#8c8c8c' : p.type === 'vet' ? '#1677ff' : '#722ed1',
            }))}
            onSelect={(id) => setSelected(mapPlaces.find((p) => p.id === id) || null)}
          />
          <Space style={{ marginTop: 8 }} wrap>
            <Tag color="blue">{t('places.types.vet')}</Tag>
            <Tag color="purple">{t('places.types.hotel')}</Tag>
            <Tag>{t('common.hidden')}</Tag>
          </Space>
        </Card>
      )}

      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected?.name} width="min(420px, 100vw)">
        {selected && (
          <Space direction="vertical" style={{ width: '100%' }} size="large">
            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label={t('places.type')}>{t(`places.types.${selected.type}`)}</Descriptions.Item>
              <Descriptions.Item label={t('places.address')}>{selected.address || '—'}</Descriptions.Item>
              <Descriptions.Item label={t('users.phone')}>{selected.phone || '—'}</Descriptions.Item>
              <Descriptions.Item label={t('places.website')}>
                {selected.website ? <a href={selected.website} target="_blank" rel="noreferrer">{selected.website}</a> : '—'}
              </Descriptions.Item>
              <Descriptions.Item label={t('places.hours')}>{selected.opening_hours || '—'}</Descriptions.Item>
              <Descriptions.Item label={t('places.fetched')}>{fmtDateTime(selected.fetched_at)}</Descriptions.Item>
              <Descriptions.Item label={t('places.verified')}>
                <Switch checked={selected.verified} onChange={(verified) => update(selected, { verified })} />
              </Descriptions.Item>
              <Descriptions.Item label={t('common.hidden')}>
                <Switch checked={selected.hidden} onChange={(hidden) => update(selected, { hidden })} />
              </Descriptions.Item>
            </Descriptions>
            <MapView height={260} markers={[{ id: selected.id, lat: selected.lat, lng: selected.lng, title: selected.name }]} />
          </Space>
        )}
      </Drawer>
    </div>
  );
}
