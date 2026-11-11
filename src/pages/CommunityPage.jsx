// A8 : community moderation
//   Lost pets / Adoption : list + map , view , edit , hide , delete (whole item or one photo)
//   Applications : read only
// ?post=<id> / ?tab=adoptions&adoption=<id> opens that item (links from the user page).

import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Alert,
  App,
  Avatar,
  Button,
  Card,
  Descriptions,
  Drawer,
  Form,
  Input,
  InputNumber,
  Popconfirm,
  Segmented,
  Select,
  Space,
  Spin,
  Switch,
  Table,
  Tabs,
  Tag,
} from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { api, photoUrl } from '../api/client';
import useRemoteTable from '../components/useRemoteTable';
import ExportButtons from '../components/ExportButtons';
import MapView from '../components/MapView';
import PhotoGallery from '../components/PhotoGallery';
import { HiddenTag, SpeciesText, StatusTag } from '../components/Tags';
import { fmtDate, fmtDateTime, SPECIES } from '../utils/format';

// what differs between lost posts and adoption animals
const KINDS = {
  posts: {
    path: '/posts',
    statuses: ['active', 'reunited'],
    name: (r) => r.pet_name,
    place: (r) => r.last_seen_place,
    color: '#f5222d',
  },
  adoptions: {
    path: '/adoptions',
    statuses: ['available', 'adopted'],
    name: (r) => r.name,
    place: (r) => r.area,
    color: '#52c41a',
  },
};

function EditForm({ kind, item, onSave, busy }) {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  useEffect(() => form.setFieldsValue(item), [item, form]);
  const statuses = KINDS[kind].statuses;

  return (
    <Form form={form} layout="vertical" onFinish={onSave}>
      {kind === 'posts' ? (
        <>
          <Form.Item name="pet_name" label={t('common.name')} rules={[{ max: 60 }]}><Input /></Form.Item>
          <Form.Item name="breed" label={t('pets.breed')} rules={[{ max: 80 }]}><Input /></Form.Item>
          <Form.Item name="colour" label={t('community.colour')} rules={[{ required: true, max: 80 }]}><Input /></Form.Item>
          <Form.Item name="special_features" label={t('community.features')} rules={[{ max: 1000 }]}><Input.TextArea rows={3} /></Form.Item>
          <Form.Item name="last_seen_place" label={t('community.lastSeenPlace')} rules={[{ max: 150 }]}><Input /></Form.Item>
        </>
      ) : (
        <>
          <Form.Item name="name" label={t('common.name')} rules={[{ required: true, max: 60 }]}><Input /></Form.Item>
          <Form.Item name="breed" label={t('pets.breed')} rules={[{ max: 80 }]}><Input /></Form.Item>
          <Form.Item name="gender" label={t('pets.gender')}>
            <Select options={['male', 'female', 'unknown'].map((g) => ({ value: g, label: t(`pets.genders.${g}`) }))} />
          </Form.Item>
          <Form.Item name="age_months" label={t('community.ageMonths')} rules={[{ required: true }]}>
            <InputNumber min={0} max={360} style={{ width: '100%' }} />
          </Form.Item>
          <Space size="large">
            <Form.Item name="vaccinated" label={t('community.vaccinated')} valuePropName="checked"><Switch /></Form.Item>
            <Form.Item name="neutered" label={t('community.neutered')} valuePropName="checked"><Switch /></Form.Item>
          </Space>
          <Form.Item name="health_notes" label={t('community.healthNotes')} rules={[{ max: 1000 }]}><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="care_needs" label={t('community.careNeeds')} rules={[{ max: 1000 }]}><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="area" label={t('community.area')} rules={[{ required: true, max: 150 }]}><Input /></Form.Item>
        </>
      )}
      <Form.Item name="species" label={t('pets.species')}>
        <Select options={SPECIES.map((s) => ({ value: s, label: t(`species.${s}`) }))} />
      </Form.Item>
      <Form.Item name="status" label={t('common.status')}>
        <Select options={statuses.map((s) => ({ value: s, label: t(`status.${s}`) }))} />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={busy}>{t('common.save')}</Button>
    </Form>
  );
}

function ItemDrawer({ kind, id, onClose, onChanged }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [item, setItem] = useState(null);
  const [busy, setBusy] = useState(false);
  const path = `${KINDS[kind].path}/${id}`;

  const load = useCallback(async () => {
    try {
      setItem(await api.get(path));
    } catch (err) {
      message.error(err.message);
    }
  }, [path, message]);

  useEffect(() => {
    setItem(null);
    load();
  }, [load]);

  const act = async (fn, okMsg, close = false) => {
    setBusy(true);
    try {
      const result = await fn();
      message.success(okMsg);
      onChanged();
      if (close) onClose();
      else if (result) setItem((old) => ({ ...old, ...result }));
      else load();
    } catch (err) {
      message.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const save = (values) => {
    const keep = kind === 'posts'
      ? ['pet_name', 'breed', 'colour', 'special_features', 'last_seen_place', 'species', 'status']
      : ['name', 'breed', 'gender', 'age_months', 'vaccinated', 'neutered', 'health_notes', 'care_needs', 'area', 'species', 'status'];
    const body = Object.fromEntries(keep.map((k) => [k, values[k] === undefined ? null : values[k]]));
    if (kind === 'adoptions') {
      body.vaccinated = !!values.vaccinated;
      body.neutered = !!values.neutered;
    }
    act(() => api.patch(path, body), t('common.saved'));
  };

  const name = item ? KINDS[kind].name(item) || t('common.noName') : '';

  return (
    <Drawer open onClose={onClose} width="min(560px, 100vw)" title={name} destroyOnClose>
      {!item ? (
        <Spin />
      ) : (
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          {item.hidden && <Alert type="warning" showIcon message={t('community.hiddenBanner')} />}
          <Space wrap>
            <Space>
              {t('common.hidden')}
              <Switch checked={item.hidden} loading={busy} onChange={(hidden) => act(() => api.patch(path, { hidden }), t('common.saved'))} />
            </Space>
            <Popconfirm
              title={t('community.deleteConfirm')}
              okButtonProps={{ danger: true }}
              onConfirm={() => act(() => api.del(path), t('common.deleted'), true)}
            >
              <Button danger icon={<DeleteOutlined />}>{t('common.delete')}</Button>
            </Popconfirm>
          </Space>
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label={t('pets.owner')}>
              <Link to={`/users/${item.user_id}`}>{item.owner_name || item.owner_email}</Link>
            </Descriptions.Item>
            <Descriptions.Item label={t('common.status')}><StatusTag value={item.status} /></Descriptions.Item>
            {kind === 'posts' ? (
              <>
                <Descriptions.Item label={t('community.lastSeenAt')}>{fmtDateTime(item.last_seen_at)}</Descriptions.Item>
                <Descriptions.Item label={t('community.lastSeenPlace')}>{item.last_seen_place || '—'}</Descriptions.Item>
              </>
            ) : (
              <>
                <Descriptions.Item label={t('community.temperament')}>
                  {(item.temperament || []).map((x) => <Tag key={x}>{x}</Tag>)}
                </Descriptions.Item>
                <Descriptions.Item label={t('community.applicationsCount')}>{item.application_count}</Descriptions.Item>
              </>
            )}
            <Descriptions.Item label={t('common.created')}>{fmtDateTime(item.created_at)}</Descriptions.Item>
          </Descriptions>
          <Card size="small" title={t('community.photos')}>
            <PhotoGallery
              photos={item.photos}
              onDelete={(photoId) => act(() => api.del(`${path}/photos/${photoId}`), t('common.deleted'))}
            />
          </Card>
          <MapView height={220} markers={[{ id: item.id, lat: item.lat, lng: item.lng, title: name, color: KINDS[kind].color }]} />
          {kind === 'adoptions' && (
            <Card size="small" title={`${t('community.applications')} (${item.applications.length})`}>
              <Table
                rowKey="id"
                size="small"
                pagination={false}
                dataSource={item.applications}
                columns={[
                  { title: t('community.applicant'), key: 'u', render: (_, a) => <Link to={`/users/${a.user_id}`}>{a.user_name || a.user_email}</Link> },
                  { title: t('common.status'), dataIndex: 'status', render: (v) => <StatusTag value={v} /> },
                  { title: t('common.date'), dataIndex: 'created_at', render: fmtDate },
                ]}
              />
            </Card>
          )}
          <Card size="small" title={t('common.edit')}>
            <EditForm kind={kind} item={item} onSave={save} busy={busy} />
          </Card>
        </Space>
      )}
    </Drawer>
  );
}

function ContentTab({ kind, openId, onOpen }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const k = KINDS[kind];
  const { setFilter, tableProps, fetchAll, reload } = useRemoteTable(k.path);
  const [view, setView] = useState('table');
  const [mapItems, setMapItems] = useState([]);

  useEffect(() => {
    if (view !== 'map') return;
    fetchAll().then(setMapItems).catch((err) => message.error(err.message));
  }, [view, fetchAll, message]);

  const columns = [
    {
      title: t('common.name'),
      key: 'name',
      render: (_, r) => (
        <a onClick={() => onOpen(r.id)} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Avatar shape="square" src={photoUrl(r.cover_url)}>{(k.name(r) || '?')[0]}</Avatar>
          {k.name(r) || t('common.noName')}
        </a>
      ),
    },
    { title: t('pets.species'), dataIndex: 'species', render: (v) => <SpeciesText value={v} /> },
    { title: kind === 'posts' ? t('community.lastSeenPlace') : t('community.area'), key: 'place', render: (_, r) => k.place(r) || '—' },
    { title: t('pets.owner'), key: 'owner', render: (_, r) => <Link to={`/users/${r.user_id}`}>{r.owner_name || r.owner_email}</Link> },
    ...(kind === 'adoptions' ? [{ title: t('community.applicationsCount'), dataIndex: 'application_count' }] : []),
    { title: t('common.status'), key: 'status', render: (_, r) => <><StatusTag value={r.status} /><HiddenTag hidden={r.hidden} /></> },
    { title: t('common.created'), dataIndex: 'created_at', render: fmtDate },
  ];

  const csvColumns = [
    { title: 'ID', key: 'id' },
    { title: t('common.name'), key: 'name', value: k.name },
    { title: t('pets.species'), key: 'species' },
    { title: t('pets.breed'), key: 'breed' },
    { title: kind === 'posts' ? t('community.lastSeenPlace') : t('community.area'), key: 'place', value: k.place },
    { title: 'Lat', key: 'lat' },
    { title: 'Lng', key: 'lng' },
    { title: t('pets.owner'), key: 'owner_name' },
    { title: t('common.status'), key: 'status' },
    { title: t('common.hidden'), key: 'hidden' },
    { title: t('common.created'), key: 'created_at', value: (r) => fmtDateTime(r.created_at) },
  ];

  return (
    <div id={`community-${kind}`}>
      <div className="filters no-print">
        <Input.Search allowClear placeholder={t('common.search')} onSearch={(v) => setFilter('q', v)} style={{ width: 240 }} />
        <Select allowClear placeholder={t('pets.species')} style={{ width: 130 }} onChange={(v) => setFilter('species', v)}
          options={SPECIES.map((s) => ({ value: s, label: t(`species.${s}`) }))} />
        <Select allowClear placeholder={t('common.status')} style={{ width: 140 }} onChange={(v) => setFilter('status', v)}
          options={k.statuses.map((s) => ({ value: s, label: t(`status.${s}`) }))} />
        <Select allowClear placeholder={t('common.visibility')} style={{ width: 140 }} onChange={(v) => setFilter('hidden', v)}
          options={[{ value: 'false', label: t('common.visible') }, { value: 'true', label: t('common.hidden') }]} />
        <Segmented value={view} onChange={setView} options={[{ value: 'table', label: t('common.table') }, { value: 'map', label: t('common.map') }]} />
        <div style={{ flex: 1 }} />
        <ExportButtons filename={kind === 'posts' ? 'lost-posts' : 'adoptions'} columns={csvColumns} getRows={fetchAll} printId={`community-${kind}`} />
      </div>
      {view === 'table' ? (
        <Table columns={columns} {...tableProps} />
      ) : (
        <MapView
          height={520}
          markers={mapItems.map((r) => ({
            id: r.id,
            lat: r.lat,
            lng: r.lng,
            title: k.name(r) || t('common.noName'),
            subtitle: k.place(r),
            color: r.hidden ? '#8c8c8c' : k.color,
          }))}
          onSelect={onOpen}
        />
      )}
      {openId && <ItemDrawer kind={kind} id={openId} onClose={() => onOpen(null)} onChanged={reload} />}
    </div>
  );
}

function ApplicationsTab() {
  const { t } = useTranslation();
  const { setFilter, tableProps, fetchAll } = useRemoteTable('/adoption-applications');
  const csvColumns = [
    { title: 'ID', key: 'id' },
    { title: t('community.animal'), key: 'animal_name' },
    { title: t('community.applicant'), key: 'user_name' },
    { title: t('users.email'), key: 'user_email' },
    { title: t('community.poster'), key: 'poster_name' },
    { title: t('common.status'), key: 'status' },
    { title: t('common.date'), key: 'created_at', value: (r) => fmtDateTime(r.created_at) },
  ];
  return (
    <div id="community-applications">
      <Alert type="info" showIcon message={t('community.applicationsReadOnly')} style={{ marginBottom: 12 }} className="no-print" />
      <div className="filters no-print">
        <Input.Search allowClear placeholder={t('common.search')} onSearch={(v) => setFilter('q', v)} style={{ width: 240 }} />
        <Select allowClear placeholder={t('common.status')} style={{ width: 140 }} onChange={(v) => setFilter('status', v)}
          options={['pending', 'approved', 'declined'].map((s) => ({ value: s, label: t(`status.${s}`) }))} />
        <div style={{ flex: 1 }} />
        <ExportButtons filename="adoption-applications" columns={csvColumns} getRows={fetchAll} printId="community-applications" />
      </div>
      <Table
        columns={[
          { title: t('community.animal'), dataIndex: 'animal_name' },
          { title: t('community.applicant'), key: 'u', render: (_, r) => <Link to={`/users/${r.user_id}`}>{r.user_name || r.user_email}</Link> },
          { title: t('community.poster'), key: 'p', render: (_, r) => <Link to={`/users/${r.poster_id}`}>{r.poster_name}</Link> },
          { title: t('common.status'), dataIndex: 'status', render: (v) => <StatusTag value={v} /> },
          { title: t('common.date'), dataIndex: 'created_at', render: fmtDateTime },
        ]}
        {...tableProps}
      />
    </div>
  );
}

export default function CommunityPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'posts';

  const setParam = (changes) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === undefined) next.delete(key);
      else next.set(key, String(value));
    }
    setParams(next, { replace: true });
  };

  return (
    <div>
      <div className="page-header">
        <h2>{t('menu.community')}</h2>
      </div>
      <Card>
        <Tabs
          activeKey={tab}
          onChange={(key) => setParam({ tab: key, post: null, adoption: null })}
          destroyInactiveTabPane
          items={[
            {
              key: 'posts',
              label: t('community.lost'),
              children: <ContentTab kind="posts" openId={params.get('post')} onOpen={(id) => setParam({ post: id })} />,
            },
            {
              key: 'adoptions',
              label: t('community.adoption'),
              children: <ContentTab kind="adoptions" openId={params.get('adoption')} onOpen={(id) => setParam({ adoption: id })} />,
            },
            { key: 'applications', label: t('community.applications'), children: <ApplicationsTab /> },
          ]}
        />
      </Card>
    </div>
  );
}
