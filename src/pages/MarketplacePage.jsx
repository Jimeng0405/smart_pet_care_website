// A9 : marketplace
//   Listings : search / filter , view , edit , hide , delete (whole listing or one photo)
//   Sellers + ratings : view , delete a rating
//   Categories : add , rename , reorder (no delete : listings point at them)
// ?listing=<id> opens that listing (links from the user page).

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
  Modal,
  Popconfirm,
  Rate,
  Select,
  Space,
  Spin,
  Switch,
  Table,
  Tabs,
} from 'antd';
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { api, photoUrl } from '../api/client';
import useRemoteTable from '../components/useRemoteTable';
import ExportButtons from '../components/ExportButtons';
import PhotoGallery from '../components/PhotoGallery';
import { HiddenTag, StatusTag } from '../components/Tags';
import { fmtDate, fmtDateTime, money } from '../utils/format';

function useCategories() {
  const { message } = App.useApp();
  const [categories, setCategories] = useState([]);
  const load = useCallback(() => {
    api.get('/categories').then(setCategories).catch((err) => message.error(err.message));
  }, [message]);
  useEffect(() => load(), [load]);
  return [categories, setCategories, load];
}

function ListingDrawer({ id, categories, onClose, onChanged }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [listing, setListing] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const row = await api.get(`/listings/${id}`);
      setListing(row);
      form.setFieldsValue({ ...row, price: Number(row.price) });
    } catch (err) {
      message.error(err.message);
    }
  }, [id, form, message]);

  useEffect(() => {
    setListing(null);
    load();
  }, [load]);

  const act = async (fn, okMsg, close = false) => {
    setBusy(true);
    try {
      const result = await fn();
      message.success(okMsg);
      onChanged();
      if (close) onClose();
      else if (result) setListing(result);
      else load();
    } catch (err) {
      message.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const save = (values) =>
    act(
      () =>
        api.patch(`/listings/${id}`, {
          title: values.title,
          description: values.description ?? null,
          price: values.price,
          category: values.category,
          condition: values.condition,
          location: values.location,
          status: values.status,
        }),
      t('common.saved'),
    );

  return (
    <Drawer open onClose={onClose} width="min(560px, 100vw)" title={listing?.title} destroyOnClose>
      {!listing ? (
        <Spin />
      ) : (
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          {listing.hidden && <Alert type="warning" showIcon message={t('market.hiddenBanner')} />}
          <Space wrap>
            <Space>
              {t('common.hidden')}
              <Switch checked={listing.hidden} loading={busy} onChange={(hidden) => act(() => api.patch(`/listings/${id}`, { hidden }), t('common.saved'))} />
            </Space>
            <Popconfirm
              title={t('market.deleteConfirm')}
              okButtonProps={{ danger: true }}
              onConfirm={() => act(() => api.del(`/listings/${id}`), t('common.deleted'), true)}
            >
              <Button danger icon={<DeleteOutlined />}>{t('common.delete')}</Button>
            </Popconfirm>
          </Space>
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label={t('market.seller')}>
              <Link to={`/users/${listing.user_id}`}>{listing.seller_name || listing.seller_email}</Link>
            </Descriptions.Item>
            <Descriptions.Item label={t('market.sellerRating')}>
              {listing.seller_rating_count ? `${listing.seller_rating} ★ (${listing.seller_rating_count})` : '—'}
            </Descriptions.Item>
            <Descriptions.Item label={t('common.status')}><StatusTag value={listing.status} /></Descriptions.Item>
            {listing.original_price && <Descriptions.Item label={t('market.originalPrice')}>{money(listing.original_price)}</Descriptions.Item>}
            {listing.sold_at && <Descriptions.Item label={t('market.soldAt')}>{fmtDateTime(listing.sold_at)}</Descriptions.Item>}
            <Descriptions.Item label={t('common.created')}>{fmtDateTime(listing.created_at)}</Descriptions.Item>
          </Descriptions>
          <Card size="small" title={t('community.photos')}>
            <PhotoGallery photos={listing.photos} onDelete={(photoId) => act(() => api.del(`/listings/${id}/photos/${photoId}`), t('common.deleted'))} />
          </Card>
          <Card size="small" title={t('common.edit')}>
            <Form form={form} layout="vertical" onFinish={save}>
              <Form.Item name="title" label={t('market.titleField')} rules={[{ required: true, max: 80 }]}><Input /></Form.Item>
              <Form.Item name="description" label={t('market.description')} rules={[{ max: 2000 }]}><Input.TextArea rows={4} /></Form.Item>
              <Space wrap>
                <Form.Item name="price" label={t('common.price')} rules={[{ required: true }]}>
                  <InputNumber min={0} step={0.5} addonBefore="RM" />
                </Form.Item>
                <Form.Item name="condition" label={t('market.condition')}>
                  <Select style={{ width: 120 }} options={['new', 'used'].map((c) => ({ value: c, label: t(`market.conditions.${c}`) }))} />
                </Form.Item>
                <Form.Item name="status" label={t('common.status')}>
                  <Select style={{ width: 120 }} options={['active', 'sold'].map((s) => ({ value: s, label: t(`status.${s}`) }))} />
                </Form.Item>
              </Space>
              <Form.Item name="category" label={t('market.category')}>
                <Select options={categories.map((c) => ({ value: c.slug, label: c.name }))} />
              </Form.Item>
              <Form.Item name="location" label={t('market.location')} rules={[{ required: true, max: 120 }]}><Input /></Form.Item>
              <Button type="primary" htmlType="submit" loading={busy}>{t('common.save')}</Button>
            </Form>
          </Card>
        </Space>
      )}
    </Drawer>
  );
}

function ListingsTab({ categories, openId, onOpen }) {
  const { t } = useTranslation();
  const { setFilter, tableProps, fetchAll, reload } = useRemoteTable('/listings');
  const [price, setPrice] = useState([null, null]);

  const columns = [
    {
      title: t('market.titleField'),
      key: 'title',
      render: (_, l) => (
        <a onClick={() => onOpen(l.id)} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Avatar shape="square" src={photoUrl(l.cover_url)}>{l.title[0]}</Avatar>
          {l.title}
        </a>
      ),
    },
    { title: t('common.price'), dataIndex: 'price', render: money, sorter: (a, b) => a.price - b.price },
    { title: t('market.category'), dataIndex: 'category_name' },
    { title: t('market.condition'), dataIndex: 'condition', render: (v) => t(`market.conditions.${v}`) },
    { title: t('market.seller'), key: 'seller', render: (_, l) => <Link to={`/users/${l.user_id}`}>{l.seller_name || l.seller_email}</Link> },
    { title: t('common.status'), key: 'status', render: (_, l) => <><StatusTag value={l.status} /><HiddenTag hidden={l.hidden} /></> },
    { title: t('common.created'), dataIndex: 'created_at', render: fmtDate },
  ];

  const csvColumns = [
    { title: 'ID', key: 'id' },
    { title: t('market.titleField'), key: 'title' },
    { title: t('common.price'), key: 'price' },
    { title: t('market.category'), key: 'category_name' },
    { title: t('market.condition'), key: 'condition' },
    { title: t('market.location'), key: 'location' },
    { title: t('market.seller'), key: 'seller_name' },
    { title: t('common.status'), key: 'status' },
    { title: t('common.hidden'), key: 'hidden' },
    { title: t('common.created'), key: 'created_at', value: (l) => fmtDateTime(l.created_at) },
  ];

  return (
    <div id="market-listings">
      <div className="filters no-print">
        <Input.Search allowClear placeholder={t('common.search')} onSearch={(v) => setFilter('q', v)} style={{ width: 220 }} />
        <Select allowClear placeholder={t('market.category')} style={{ width: 170 }} onChange={(v) => setFilter('category', v)}
          options={categories.map((c) => ({ value: c.slug, label: c.name }))} />
        <Select allowClear placeholder={t('common.status')} style={{ width: 120 }} onChange={(v) => setFilter('status', v)}
          options={['active', 'sold'].map((s) => ({ value: s, label: t(`status.${s}`) }))} />
        <Select allowClear placeholder={t('common.visibility')} style={{ width: 130 }} onChange={(v) => setFilter('hidden', v)}
          options={[{ value: 'false', label: t('common.visible') }, { value: 'true', label: t('common.hidden') }]} />
        <Space.Compact>
          <InputNumber min={0} placeholder={t('market.minPrice')} value={price[0]} onChange={(v) => setPrice([v, price[1]])} style={{ width: 110 }} />
          <InputNumber min={0} placeholder={t('market.maxPrice')} value={price[1]} onChange={(v) => setPrice([price[0], v])} style={{ width: 110 }} />
          <Button onClick={() => { setFilter('min_price', price[0] ?? undefined); setFilter('max_price', price[1] ?? undefined); }}>
            {t('common.apply')}
          </Button>
        </Space.Compact>
        <div style={{ flex: 1 }} />
        <ExportButtons filename="listings" columns={csvColumns} getRows={fetchAll} printId="market-listings" />
      </div>
      <Table columns={columns} {...tableProps} />
      {openId && <ListingDrawer id={openId} categories={categories} onClose={() => onOpen(null)} onChanged={reload} />}
    </div>
  );
}

function SellersTab() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const sellers = useRemoteTable('/sellers');
  const [sellerId, setSellerId] = useState(null);
  const ratings = useRemoteTable('/seller-ratings');

  useEffect(() => ratings.setFilter('seller_id', sellerId || undefined), [sellerId]); // eslint-disable-line react-hooks/exhaustive-deps

  const deleteRating = async (id) => {
    try {
      await api.del(`/seller-ratings/${id}`);
      message.success(t('common.deleted'));
      ratings.reload();
      sellers.reload();
    } catch (err) {
      message.error(err.message);
    }
  };

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div id="market-sellers">
        <div className="filters no-print">
          <Input.Search allowClear placeholder={t('common.search')} onSearch={(v) => sellers.setFilter('q', v)} style={{ width: 240 }} />
          <div style={{ flex: 1 }} />
          <ExportButtons
            filename="sellers"
            getRows={sellers.fetchAll}
            printId="market-sellers"
            columns={[
              { title: 'ID', key: 'id' },
              { title: t('common.name'), key: 'name' },
              { title: t('users.email'), key: 'email' },
              { title: t('market.activeListings'), key: 'active_listings' },
              { title: t('market.soldListings'), key: 'sold_listings' },
              { title: t('sitters.rating'), key: 'rating' },
              { title: t('market.ratings'), key: 'rating_count' },
            ]}
          />
        </div>
        <Table
          {...sellers.tableProps}
          columns={[
            { title: t('common.name'), key: 'n', render: (_, s) => <Link to={`/users/${s.id}`}>{s.name || s.email}</Link> },
            { title: t('market.activeListings'), dataIndex: 'active_listings' },
            { title: t('market.soldListings'), dataIndex: 'sold_listings' },
            { title: t('sitters.rating'), key: 'r', render: (_, s) => (s.rating_count ? <><Rate disabled allowHalf value={s.rating} style={{ fontSize: 12 }} /> {s.rating} ({s.rating_count})</> : '—') },
            { title: '', key: 'a', className: 'no-print', render: (_, s) => <a onClick={() => setSellerId(s.id)}>{t('market.viewRatings')}</a> },
          ]}
        />
      </div>
      <Card
        id="market-ratings"
        size="small"
        title={t('market.ratings')}
        extra={sellerId && <Button size="small" onClick={() => setSellerId(null)}>{t('market.allSellers')}</Button>}
      >
        <Table
          {...ratings.tableProps}
          columns={[
            { title: t('market.seller'), key: 's', render: (_, r) => <Link to={`/users/${r.seller_id}`}>{r.seller_name}</Link> },
            { title: t('market.buyer'), key: 'b', render: (_, r) => (r.buyer_id ? <Link to={`/users/${r.buyer_id}`}>{r.buyer_name}</Link> : '—') },
            { title: t('market.titleField'), dataIndex: 'listing_title', render: (v) => v || t('market.deletedListing') },
            { title: t('sitters.rating'), dataIndex: 'stars', render: (v) => <Rate disabled value={v} style={{ fontSize: 12 }} /> },
            { title: t('sitters.comment'), dataIndex: 'comment', render: (v) => v || '—' },
            { title: t('common.date'), dataIndex: 'created_at', render: fmtDate },
            {
              title: '',
              key: 'del',
              className: 'no-print',
              render: (_, r) => (
                <Popconfirm title={t('market.deleteRatingConfirm')} okButtonProps={{ danger: true }} onConfirm={() => deleteRating(r.id)}>
                  <Button size="small" danger icon={<DeleteOutlined />} />
                </Popconfirm>
              ),
            },
          ]}
        />
      </Card>
    </Space>
  );
}

function CategoriesTab({ categories, setCategories }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [modal, setModal] = useState(null); // { mode: 'add' } | { mode: 'rename', slug }
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm();

  const call = async (fn, okMsg) => {
    setBusy(true);
    try {
      setCategories(await fn());
      message.success(okMsg);
      return true;
    } catch (err) {
      message.error(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const move = (index, delta) => {
    const slugs = categories.map((c) => c.slug);
    const [item] = slugs.splice(index, 1);
    slugs.splice(index + delta, 0, item);
    call(() => api.put('/categories/order', { slugs }), t('market.orderSaved'));
  };

  const submit = async (values) => {
    const done =
      modal.mode === 'add'
        ? await call(() => api.post('/categories', values), t('common.saved'))
        : await call(() => api.patch(`/categories/${modal.slug}`, { name: values.name }), t('common.saved'));
    if (done) setModal(null);
  };

  return (
    <div>
      <Alert type="info" showIcon message={t('market.categoriesHint')} style={{ marginBottom: 12 }} />
      <Button icon={<PlusOutlined />} style={{ marginBottom: 12 }} onClick={() => { form.resetFields(); setModal({ mode: 'add' }); }}>
        {t('market.addCategory')}
      </Button>
      <Table
        rowKey="slug"
        pagination={false}
        loading={busy}
        dataSource={categories}
        columns={[
          { title: '#', key: 'i', render: (_, __, i) => i + 1, width: 50 },
          { title: t('common.name'), dataIndex: 'name' },
          { title: t('market.slug'), dataIndex: 'slug', render: (v) => <code>{v}</code> },
          { title: t('market.listingCount'), dataIndex: 'listing_count' },
          {
            title: '',
            key: 'actions',
            render: (_, c, i) => (
              <Space>
                <Button size="small" icon={<ArrowUpOutlined />} disabled={i === 0} onClick={() => move(i, -1)} />
                <Button size="small" icon={<ArrowDownOutlined />} disabled={i === categories.length - 1} onClick={() => move(i, 1)} />
                <Button size="small" icon={<EditOutlined />} onClick={() => { form.setFieldsValue({ name: c.name }); setModal({ mode: 'rename', slug: c.slug }); }} />
              </Space>
            ),
          },
        ]}
      />
      <Modal
        open={!!modal}
        title={modal?.mode === 'add' ? t('market.addCategory') : t('market.renameCategory')}
        onCancel={() => setModal(null)}
        onOk={() => form.submit()}
        confirmLoading={busy}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={submit}>
          <Form.Item name="name" label={t('common.name')} rules={[{ required: true, max: 50 }]}><Input /></Form.Item>
          {modal?.mode === 'add' && (
            <Form.Item
              name="slug"
              label={t('market.slug')}
              extra={t('market.slugHint')}
              rules={[{ required: true, pattern: /^[a-z0-9_]{2,30}$/, message: t('market.slugHint') }]}
            >
              <Input />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  );
}

export default function MarketplacePage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useCategories();
  const tab = params.get('tab') || 'listings';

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
        <h2>{t('menu.marketplace')}</h2>
      </div>
      <Card>
        <Tabs
          activeKey={tab}
          onChange={(key) => setParam({ tab: key, listing: null })}
          destroyInactiveTabPane
          items={[
            {
              key: 'listings',
              label: t('market.listings'),
              children: <ListingsTab categories={categories} openId={params.get('listing')} onOpen={(id) => setParam({ listing: id })} />,
            },
            { key: 'sellers', label: t('market.sellersAndRatings'), children: <SellersTab /> },
            { key: 'categories', label: t('market.categories'), children: <CategoriesTab categories={categories} setCategories={setCategories} /> },
          ]}
        />
      </Card>
    </div>
  );
}
