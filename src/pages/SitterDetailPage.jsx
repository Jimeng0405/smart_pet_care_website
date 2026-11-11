// A5 : one sitter -> profile , services , reviews (delete abusive ones) , bookings ; edit text , hide.

import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  App,
  Avatar,
  Button,
  Card,
  Descriptions,
  Form,
  Input,
  Modal,
  Popconfirm,
  Rate,
  Skeleton,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
} from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, EditOutlined, UserOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import ExportButtons from '../components/ExportButtons';
import { StatusTag } from '../components/Tags';
import { fmtDate, fmtDateTime, money } from '../utils/format';

export default function SitterDetailPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    try {
      setData(await api.get(`/sitters/${id}`));
    } catch (err) {
      message.error(err.message);
    }
  }, [id, message]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) return <Skeleton active />;
  const { sitter } = data;

  const patch = async (body) => {
    setBusy(true);
    try {
      await api.patch(`/sitters/${id}`, body);
      message.success(t('common.saved'));
      setEditing(false);
      load();
    } catch (err) {
      message.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const deleteReview = async (reviewId) => {
    try {
      await api.del(`/reviews/${reviewId}`);
      message.success(t('common.deleted'));
      load();
    } catch (err) {
      message.error(err.message);
    }
  };

  return (
    <div id="sitter-detail">
      <div className="page-header">
        <Space>
          <Button className="no-print" icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} />
          <h2>{sitter.name || sitter.email}</h2>
          <StatusTag value={sitter.subscription_status} />
        </Space>
        <Space className="no-print" wrap>
          <Space>
            {t('sitters.hideFromList')}
            <Switch checked={sitter.hidden} loading={busy} onChange={(hidden) => patch({ hidden })} />
          </Space>
          <Button
            icon={<EditOutlined />}
            onClick={() => {
              form.setFieldsValue({ bio: sitter.bio, service_area: sitter.service_area });
              setEditing(true);
            }}
          >
            {t('common.edit')}
          </Button>
          <ExportButtons printId="sitter-detail" />
        </Space>
      </div>

      {sitter.hidden && <Alert type="warning" showIcon style={{ marginBottom: 16 }} message={t('sitters.hiddenBanner')} />}

      <Card style={{ marginBottom: 16 }}>
        <Space align="start" size="large" wrap>
          <Avatar size={72} src={sitter.avatar} icon={<UserOutlined />} />
          <Descriptions column={{ xs: 1, sm: 2, lg: 3 }} size="small">
            <Descriptions.Item label={t('users.title')}>
              <Link to={`/users/${sitter.user_id}`}>{sitter.email}</Link>
            </Descriptions.Item>
            <Descriptions.Item label={t('users.phone')}>{sitter.phone || '—'}</Descriptions.Item>
            <Descriptions.Item label={t('sitters.area')}>{sitter.service_area || '—'}</Descriptions.Item>
            <Descriptions.Item label={t('sitters.experience')}>{t('sitters.years', { count: sitter.experience_years })}</Descriptions.Item>
            <Descriptions.Item label={t('sitters.animals')}>
              {(sitter.animal_types || []).map((a) => <Tag key={a}>{t(`species.${a}`, { defaultValue: a })}</Tag>)}
            </Descriptions.Item>
            <Descriptions.Item label={t('sitters.rating')}>
              {sitter.review_count ? <><Rate disabled allowHalf value={sitter.rating} style={{ fontSize: 14 }} /> {sitter.rating} ({sitter.review_count})</> : '—'}
            </Descriptions.Item>
            <Descriptions.Item label={t('sitters.subscription')}>
              <StatusTag value={sitter.subscription_status} />
              {sitter.subscription_cancel_at_period_end && <Tag color="orange">{t('sitters.cancelsAtEnd')}</Tag>}
            </Descriptions.Item>
            <Descriptions.Item label={t('sitters.periodEnd')}>{fmtDateTime(sitter.subscription_period_end)}</Descriptions.Item>
            <Descriptions.Item label={t('sitters.listed')}>{sitter.listed && !sitter.hidden ? t('common.yes') : t('common.no')}</Descriptions.Item>
            <Descriptions.Item label={t('sitters.bio')} span="filled">
              <div style={{ whiteSpace: 'pre-wrap' }}>{sitter.bio || '—'}</div>
            </Descriptions.Item>
          </Descriptions>
        </Space>
      </Card>

      <Card>
        <Tabs
          items={[
            {
              key: 'services',
              label: `${t('sitters.services')} (${data.services.length})`,
              children: (
                <Table
                  rowKey="id"
                  size="small"
                  pagination={false}
                  dataSource={data.services}
                  columns={[
                    { title: t('sitters.service'), dataIndex: 'service', render: (v) => t(`sitters.serviceTypes.${v}`, { defaultValue: v }) },
                    { title: t('common.price'), dataIndex: 'price', render: money },
                    { title: t('sitters.unit'), dataIndex: 'unit', render: (v) => t(`sitters.units.${v}`, { defaultValue: v }) },
                  ]}
                />
              ),
            },
            {
              key: 'reviews',
              label: `${t('sitters.reviews')} (${data.reviews.length})`,
              children: (
                <Table
                  rowKey="id"
                  size="small"
                  dataSource={data.reviews}
                  pagination={{ pageSize: 10 }}
                  scroll={{ x: 'max-content' }}
                  columns={[
                    { title: t('sitters.rating'), dataIndex: 'rating', render: (v) => <Rate disabled value={v} style={{ fontSize: 12 }} /> },
                    { title: t('sitters.comment'), dataIndex: 'comment', render: (v) => v || '—' },
                    { title: t('sitters.by'), key: 'by', render: (_, r) => <Link to={`/users/${r.user_id}`}>{r.user_name}</Link> },
                    { title: t('common.date'), dataIndex: 'created_at', render: fmtDate },
                    {
                      title: '',
                      key: 'del',
                      className: 'no-print',
                      render: (_, r) => (
                        <Popconfirm title={t('sitters.deleteReviewConfirm')} okButtonProps={{ danger: true }} onConfirm={() => deleteReview(r.id)}>
                          <Button size="small" danger icon={<DeleteOutlined />} />
                        </Popconfirm>
                      ),
                    },
                  ]}
                />
              ),
            },
            {
              key: 'bookings',
              label: `${t('users.bookings')} (${data.bookings.length})`,
              children: (
                <Table
                  rowKey="id"
                  size="small"
                  dataSource={data.bookings}
                  pagination={{ pageSize: 10 }}
                  scroll={{ x: 'max-content' }}
                  columns={[
                    { title: t('pets.owner'), key: 'owner', render: (_, b) => <Link to={`/users/${b.owner_id}`}>{b.owner_name}</Link> },
                    { title: t('sitters.service'), dataIndex: 'service', render: (v) => t(`sitters.serviceTypes.${v}`, { defaultValue: v || '—' }) },
                    { title: t('users.start'), dataIndex: 'start_at', render: fmtDateTime },
                    { title: t('sitters.end'), dataIndex: 'end_at', render: fmtDateTime },
                    { title: t('common.price'), dataIndex: 'price', render: money },
                    { title: t('common.status'), dataIndex: 'status', render: (v) => <StatusTag value={v} /> },
                  ]}
                />
              ),
            },
          ]}
        />
      </Card>

      <Modal open={editing} title={t('sitters.editTitle')} onCancel={() => setEditing(false)} onOk={() => form.submit()} confirmLoading={busy} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={patch}>
          <Form.Item name="service_area" label={t('sitters.area')} rules={[{ max: 150 }]}>
            <Input />
          </Form.Item>
          <Form.Item name="bio" label={t('sitters.bio')} rules={[{ max: 1000 }]}>
            <Input.TextArea rows={5} showCount maxLength={1000} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
