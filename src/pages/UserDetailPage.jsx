// A3 : user 360° view -> profile , pets , bookings , listings , lost posts , adoptions , status history
// actions : edit , suspend / reactivate (with reason) , password reset / verification email , delete.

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
  Skeleton,
  Space,
  Table,
  Tabs,
  Tag,
  Timeline,
} from 'antd';
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  EditOutlined,
  MailOutlined,
  StopOutlined,
  CheckCircleOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { HiddenTag, SpeciesText, StatusTag } from '../components/Tags';
import ExportButtons from '../components/ExportButtons';
import { fmtDate, fmtDateTime, LOGIN_TYPES, money } from '../utils/format';

export default function UserDetailPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(false);
  const [statusModal, setStatusModal] = useState(null); // 'suspend' | 'reactivate'
  const [busy, setBusy] = useState(false);
  const [editForm] = Form.useForm();
  const [reasonForm] = Form.useForm();

  const load = useCallback(async () => {
    try {
      setData(await api.get(`/users/${id}`));
    } catch (err) {
      message.error(err.message);
    }
  }, [id, message]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) return <Skeleton active />;
  const { user } = data;

  const run = async (fn, okMsg) => {
    setBusy(true);
    try {
      const result = await fn();
      if (okMsg) message.success(okMsg);
      return result;
    } catch (err) {
      message.error(err.message);
      throw err;
    } finally {
      setBusy(false);
    }
  };

  const saveEdit = async (values) => {
    await run(() => api.patch(`/users/${id}`, values), t('common.saved'));
    setEditing(false);
    load();
  };

  const saveStatus = async ({ reason }) => {
    await run(() => api.post(`/users/${id}/${statusModal}`, { reason }), t(`users.${statusModal}Done`));
    setStatusModal(null);
    reasonForm.resetFields();
    load();
  };

  const sendEmail = (type) => run(() => api.post(`/users/${id}/email`, { type }), t(`users.emailSent.${type}`)).catch(() => {});

  const remove = async () => {
    await run(() => api.del(`/users/${id}`), t('users.deleted'));
    navigate('/users');
  };

  const isEmailAccount = user.login_type === 1;

  const tabs = [
    {
      key: 'pets',
      label: `${t('pets.title')} (${data.pets.length})`,
      children: (
        <Table
          rowKey="id"
          size="small"
          dataSource={data.pets}
          pagination={false}
          scroll={{ x: 'max-content' }}
          columns={[
            { title: t('common.name'), dataIndex: 'name', render: (v, p) => <Link to={`/pets/${p.id}`}>{v}</Link> },
            { title: t('pets.species'), dataIndex: 'species', render: (v) => <SpeciesText value={v} /> },
            { title: t('pets.breed'), dataIndex: 'breed', render: (v) => v || '—' },
            { title: t('pets.dob'), dataIndex: 'dob', render: (v) => v || '—' },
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
            { title: t('users.bookingType'), dataIndex: 'type', render: (v) => t(`users.bookingTypes.${v}`) },
            { title: t('users.asRole'), dataIndex: 'my_role', render: (v) => t(`users.bookingRoles.${v}`) },
            {
              title: t('users.with'),
              key: 'with',
              render: (_, b) => b.place_name || b.sitter_name || '—',
            },
            { title: t('users.start'), dataIndex: 'start_at', render: fmtDateTime },
            { title: t('common.price'), dataIndex: 'price', render: money },
            { title: t('common.status'), dataIndex: 'status', render: (v) => <StatusTag value={v} /> },
          ]}
        />
      ),
    },
    {
      key: 'listings',
      label: `${t('menu.marketplace')} (${data.listings.length})`,
      children: (
        <Table
          rowKey="id"
          size="small"
          dataSource={data.listings}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 'max-content' }}
          columns={[
            {
              title: t('market.titleField'),
              dataIndex: 'title',
              render: (v, l) => <Link to={`/marketplace?listing=${l.id}`}>{v}</Link>,
            },
            { title: t('common.price'), dataIndex: 'price', render: money },
            { title: t('common.status'), key: 's', render: (_, l) => <><StatusTag value={l.status} /><HiddenTag hidden={l.hidden} /></> },
            { title: t('common.created'), dataIndex: 'created_at', render: fmtDate },
          ]}
        />
      ),
    },
    {
      key: 'lost',
      label: `${t('community.lost')} (${data.lost_posts.length})`,
      children: (
        <Table
          rowKey="id"
          size="small"
          dataSource={data.lost_posts}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 'max-content' }}
          columns={[
            {
              title: t('common.name'),
              dataIndex: 'pet_name',
              render: (v, p) => <Link to={`/community?post=${p.id}`}>{v || t('common.noName')}</Link>,
            },
            { title: t('pets.species'), dataIndex: 'species', render: (v) => <SpeciesText value={v} /> },
            { title: t('community.lastSeenPlace'), dataIndex: 'last_seen_place', render: (v) => v || '—' },
            { title: t('common.status'), key: 's', render: (_, p) => <><StatusTag value={p.status} /><HiddenTag hidden={p.hidden} /></> },
            { title: t('common.created'), dataIndex: 'created_at', render: fmtDate },
          ]}
        />
      ),
    },
    {
      key: 'adoptions',
      label: `${t('community.adoption')} (${data.adoptions.length + data.adoption_applications.length})`,
      children: (
        <Space direction="vertical" style={{ width: '100%' }}>
          <Table
            rowKey="id"
            size="small"
            title={() => t('users.postedAnimals')}
            dataSource={data.adoptions}
            pagination={false}
            scroll={{ x: 'max-content' }}
            columns={[
              {
                title: t('common.name'),
                dataIndex: 'name',
                render: (v, a) => <Link to={`/community?tab=adoptions&adoption=${a.id}`}>{v}</Link>,
              },
              { title: t('pets.species'), dataIndex: 'species', render: (v) => <SpeciesText value={v} /> },
              { title: t('community.area'), dataIndex: 'area' },
              { title: t('common.status'), key: 's', render: (_, a) => <><StatusTag value={a.status} /><HiddenTag hidden={a.hidden} /></> },
            ]}
          />
          <Table
            rowKey="id"
            size="small"
            title={() => t('users.applications')}
            dataSource={data.adoption_applications}
            pagination={false}
            scroll={{ x: 'max-content' }}
            columns={[
              { title: t('community.animal'), dataIndex: 'animal_name' },
              { title: t('common.status'), dataIndex: 'status', render: (v) => <StatusTag value={v} /> },
              { title: t('common.created'), dataIndex: 'created_at', render: fmtDate },
            ]}
          />
        </Space>
      ),
    },
    {
      key: 'history',
      label: `${t('users.statusHistory')} (${data.status_logs.length})`,
      children:
        data.status_logs.length === 0 ? (
          t('common.noData')
        ) : (
          <Timeline
            items={data.status_logs.map((l) => ({
              color: l.action === 'suspended' ? 'red' : 'green',
              children: (
                <>
                  <StatusTag value={l.action} /> {fmtDateTime(l.created_at)}
                  <div>{l.reason || '—'}</div>
                  <div style={{ opacity: 0.6 }}>{t('users.by', { name: l.admin_name || l.admin_email || '—' })}</div>
                </>
              ),
            }))}
          />
        ),
    },
  ];

  return (
    <div id="user-detail">
      <div className="page-header">
        <Space>
          <Button className="no-print" icon={<ArrowLeftOutlined />} onClick={() => navigate('/users')} />
          <h2>{user.name || t('common.noName')}</h2>
          {(data.pets.length > 0 || (!user.is_admin && !data.sitter?.active)) && (
            <Tag color="green">{t('users.roles.user')}</Tag>
          )}
          {data.sitter?.active && <Tag color="purple">{t('users.roles.sitter')}</Tag>}
          {user.is_admin && <Tag color="blue">{t('users.roles.admin')}</Tag>}
          <StatusTag value={user.suspended ? 'suspended' : 'active'} />
        </Space>
        <Space wrap className="no-print">
          <Button icon={<EditOutlined />} onClick={() => { editForm.setFieldsValue(user); setEditing(true); }}>
            {t('common.edit')}
          </Button>
          {user.suspended ? (
            <Button icon={<CheckCircleOutlined />} onClick={() => setStatusModal('reactivate')}>
              {t('users.reactivate')}
            </Button>
          ) : (
            <Button danger icon={<StopOutlined />} onClick={() => setStatusModal('suspend')} disabled={user.is_admin}>
              {t('users.suspend')}
            </Button>
          )}
          {isEmailAccount && (
            <>
              <Popconfirm title={t('users.confirmReset')} onConfirm={() => sendEmail('password_reset')}>
                <Button icon={<MailOutlined />} loading={busy}>{t('users.sendReset')}</Button>
              </Popconfirm>
              {!user.email_verified && (
                <Popconfirm title={t('users.confirmVerify')} onConfirm={() => sendEmail('verify_email')}>
                  <Button icon={<MailOutlined />} loading={busy}>{t('users.sendVerify')}</Button>
                </Popconfirm>
              )}
            </>
          )}
          <Popconfirm
            title={t('users.deleteTitle')}
            description={t('users.deleteConfirm')}
            okButtonProps={{ danger: true }}
            onConfirm={remove}
            disabled={user.is_admin}
          >
            <Button danger type="primary" icon={<DeleteOutlined />} disabled={user.is_admin}>
              {t('common.delete')}
            </Button>
          </Popconfirm>
          <ExportButtons printId="user-detail" />
        </Space>
      </div>

      {user.suspended && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          message={t('users.suspendedBanner', { reason: user.suspended_reason || '—' })}
        />
      )}

      <Card style={{ marginBottom: 16 }}>
        <Space align="start" size="large" wrap>
          <Avatar size={72} src={user.avatar} icon={<UserOutlined />} />
          <Descriptions column={{ xs: 1, sm: 2, lg: 3 }} size="small">
            <Descriptions.Item label="ID">{user.id}</Descriptions.Item>
            <Descriptions.Item label={t('users.email')}>
              {user.email || '—'} {user.email && (user.email_verified ? <Tag color="green">{t('users.verified')}</Tag> : <Tag>{t('users.notVerified')}</Tag>)}
            </Descriptions.Item>
            <Descriptions.Item label={t('users.phone')}>{user.phone || '—'}</Descriptions.Item>
            <Descriptions.Item label={t('users.loginMethod')}>{t(`users.login.${LOGIN_TYPES[user.login_type]}`, { defaultValue: '—' })}</Descriptions.Item>
            <Descriptions.Item label={t('users.language')}>{user.language}</Descriptions.Item>
            <Descriptions.Item label={t('users.registered')}>{fmtDateTime(user.created_at)}</Descriptions.Item>
            <Descriptions.Item label={t('users.lastLogin')}>{fmtDateTime(user.last_login_at)}</Descriptions.Item>
            {data.sitter?.active && (
              <Descriptions.Item label={t('menu.sitters')}>
                <Link to={`/sitters/${data.sitter.id}`}>{t('users.viewSitter')}</Link> <StatusTag value={data.sitter.subscription_status} />
              </Descriptions.Item>
            )}
            <Descriptions.Item label={t('users.description')} span="filled">{user.description || '—'}</Descriptions.Item>
          </Descriptions>
        </Space>
      </Card>

      <Card>
        <Tabs items={tabs} />
      </Card>

      <Modal
        open={editing}
        title={t('users.editTitle')}
        onCancel={() => setEditing(false)}
        onOk={() => editForm.submit()}
        confirmLoading={busy}
        destroyOnClose
      >
        <Form form={editForm} layout="vertical" onFinish={saveEdit}>
          <Form.Item name="name" label={t('common.name')} rules={[{ required: true, min: 2, max: 100 }]}>
            <Input />
          </Form.Item>
          <Form.Item name="phone" label={t('users.phone')} extra={t('users.phoneHint')}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label={t('users.description')} rules={[{ max: 500 }]}>
            <Input.TextArea rows={3} showCount maxLength={500} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={!!statusModal}
        title={statusModal ? t(`users.${statusModal}Title`) : ''}
        onCancel={() => setStatusModal(null)}
        onOk={() => reasonForm.submit()}
        okButtonProps={{ danger: statusModal === 'suspend' }}
        confirmLoading={busy}
        destroyOnClose
      >
        {statusModal === 'suspend' && <Alert type="warning" showIcon message={t('users.suspendHint')} style={{ marginBottom: 12 }} />}
        <Form form={reasonForm} layout="vertical" onFinish={saveStatus}>
          <Form.Item
            name="reason"
            label={t('users.reason')}
            rules={[{ required: statusModal === 'suspend', message: t('users.reasonRequired') }, { max: 300 }]}
          >
            <Input.TextArea rows={3} showCount maxLength={300} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
