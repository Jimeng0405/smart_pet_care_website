// A4 : one pet -> profile , photo , QR id , vaccinations (add / edit / delete) , reminders ; edit / delete the pet.

import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  App,
  Button,
  Card,
  DatePicker,
  Descriptions,
  Form,
  Image,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Skeleton,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { api, API_BASE_URL } from '../api/client';
import ExportButtons from '../components/ExportButtons';
import { SpeciesText } from '../components/Tags';
import { fmtDateTime, SPECIES } from '../utils/format';

const toDay = (d) => (d ? d.format('YYYY-MM-DD') : null);

export default function PetDetailPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(false);
  // null = closed , {} = new , a row = edit
  const [vaccination, setVaccination] = useState(null);
  const [busy, setBusy] = useState(false);
  const [petForm] = Form.useForm();
  const [vForm] = Form.useForm();

  const load = useCallback(async () => {
    try {
      setData(await api.get(`/pets/${id}`));
    } catch (err) {
      message.error(err.message);
    }
  }, [id, message]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) return <Skeleton active />;
  const { pet } = data;

  const run = async (fn, okMsg) => {
    setBusy(true);
    try {
      await fn();
      message.success(okMsg);
      return true;
    } catch (err) {
      message.error(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const savePet = async (values) => {
    const done = await run(
      () => api.patch(`/pets/${id}`, { ...values, dob: toDay(values.dob), weight_kg: values.weight_kg ?? null }),
      t('common.saved'),
    );
    if (done) {
      setEditing(false);
      load();
    }
  };

  const saveVaccination = async (values) => {
    const body = { ...values, date_given: toDay(values.date_given), next_due: toDay(values.next_due) };
    const done = await run(
      () => (vaccination.id ? api.put(`/pets/${id}/vaccinations/${vaccination.id}`, body) : api.post(`/pets/${id}/vaccinations`, body)),
      t('common.saved'),
    );
    if (done) {
      setVaccination(null);
      load();
    }
  };

  const openVaccination = (row) => {
    vForm.setFieldsValue(
      row.id
        ? { ...row, date_given: dayjs(row.date_given), next_due: row.next_due ? dayjs(row.next_due) : null }
        : { vaccine: '', date_given: dayjs(), next_due: null, notes: '' },
    );
    setVaccination(row);
  };

  return (
    <div id="pet-detail">
      <div className="page-header">
        <Space>
          <Button className="no-print" icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} />
          <h2>{pet.name}</h2>
          {pet.lost && <Tag color="red">{t('pets.lost')}</Tag>}
        </Space>
        <Space className="no-print" wrap>
          <Button
            icon={<EditOutlined />}
            onClick={() => {
              petForm.setFieldsValue({ ...pet, dob: pet.dob ? dayjs(pet.dob) : null, weight_kg: pet.weight_kg ? Number(pet.weight_kg) : null });
              setEditing(true);
            }}
          >
            {t('common.edit')}
          </Button>
          <Popconfirm
            title={t('pets.deleteConfirm')}
            okButtonProps={{ danger: true }}
            onConfirm={async () => (await run(() => api.del(`/pets/${id}`), t('common.deleted'))) && navigate('/pets')}
          >
            <Button danger type="primary" icon={<DeleteOutlined />}>
              {t('common.delete')}
            </Button>
          </Popconfirm>
          <ExportButtons printId="pet-detail" />
        </Space>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <Space align="start" size="large" wrap>
          {pet.photo_url ? (
            <Image src={pet.photo_url} width={140} height={140} style={{ objectFit: 'cover', borderRadius: 8 }} />
          ) : (
            <div style={{ width: 140, height: 140, borderRadius: 8, background: 'rgba(127,127,127,.15)', display: 'grid', placeItems: 'center' }}>
              {t('common.noPhotos')}
            </div>
          )}
          <Descriptions column={{ xs: 1, sm: 2, lg: 3 }} size="small">
            <Descriptions.Item label={t('pets.species')}><SpeciesText value={pet.species} /></Descriptions.Item>
            <Descriptions.Item label={t('pets.breed')}>{pet.breed || '—'}</Descriptions.Item>
            <Descriptions.Item label={t('pets.gender')}>{t(`pets.genders.${pet.gender}`)}</Descriptions.Item>
            <Descriptions.Item label={t('pets.dob')}>{pet.dob || '—'}</Descriptions.Item>
            <Descriptions.Item label={t('pets.weight')}>{pet.weight_kg ? `${Number(pet.weight_kg)} kg` : '—'}</Descriptions.Item>
            <Descriptions.Item label={t('pets.owner')}>
              <Link to={`/users/${pet.user_id}`}>{pet.owner_name || pet.owner_email}</Link>
            </Descriptions.Item>
            <Descriptions.Item label={t('pets.qrId')}>
              <Typography.Text copyable code>{pet.qr_id}</Typography.Text>{' '}
              <a href={`${API_BASE_URL}/public/pets/${pet.qr_id}`} target="_blank" rel="noreferrer" className="no-print">
                {t('pets.openQrPage')}
              </a>
            </Descriptions.Item>
            {pet.lost && <Descriptions.Item label={t('pets.lostMessage')}>{pet.lost_message || '—'}</Descriptions.Item>}
            <Descriptions.Item label={t('common.created')}>{fmtDateTime(pet.created_at)}</Descriptions.Item>
          </Descriptions>
        </Space>
      </Card>

      <Card
        title={t('pets.vaccinations')}
        style={{ marginBottom: 16 }}
        extra={
          <Button className="no-print" icon={<PlusOutlined />} onClick={() => openVaccination({})}>
            {t('common.add')}
          </Button>
        }
      >
        <Table
          rowKey="id"
          size="small"
          dataSource={data.vaccinations}
          pagination={false}
          scroll={{ x: 'max-content' }}
          columns={[
            { title: t('pets.vaccine'), dataIndex: 'vaccine' },
            { title: t('pets.dateGiven'), dataIndex: 'date_given' },
            { title: t('pets.nextDue'), dataIndex: 'next_due', render: (v) => v || '—' },
            { title: t('pets.notes'), dataIndex: 'notes', render: (v) => v || '—' },
            {
              title: '',
              key: 'actions',
              className: 'no-print',
              render: (_, row) => (
                <Space>
                  <Button size="small" icon={<EditOutlined />} onClick={() => openVaccination(row)} />
                  <Popconfirm
                    title={t('pets.deleteVaccinationConfirm')}
                    onConfirm={async () => (await run(() => api.del(`/pets/${id}/vaccinations/${row.id}`), t('common.deleted'))) && load()}
                  >
                    <Button size="small" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Card title={t('pets.reminders')}>
        <Table
          rowKey="id"
          size="small"
          dataSource={data.reminders}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 'max-content' }}
          columns={[
            { title: t('pets.reminderTitle'), dataIndex: 'title' },
            { title: t('pets.reminderType'), dataIndex: 'type' },
            { title: t('pets.repeat'), dataIndex: 'repeat' },
            { title: t('users.start'), dataIndex: 'start_at', render: fmtDateTime },
            { title: t('common.status'), dataIndex: 'is_active', render: (v) => (v ? <Tag color="green">{t('status.active')}</Tag> : <Tag>{t('pets.paused')}</Tag>) },
          ]}
        />
      </Card>

      <Modal open={editing} title={t('pets.editTitle')} onCancel={() => setEditing(false)} onOk={() => petForm.submit()} confirmLoading={busy} destroyOnClose>
        <Form form={petForm} layout="vertical" onFinish={savePet}>
          <Form.Item name="name" label={t('common.name')} rules={[{ required: true, max: 100 }]}>
            <Input />
          </Form.Item>
          <Form.Item name="species" label={t('pets.species')} rules={[{ required: true }]}>
            <Select options={SPECIES.map((s) => ({ value: s, label: t(`species.${s}`) }))} />
          </Form.Item>
          <Form.Item name="breed" label={t('pets.breed')} rules={[{ max: 100 }]}>
            <Input />
          </Form.Item>
          <Form.Item name="gender" label={t('pets.gender')}>
            <Select options={['male', 'female', 'unknown'].map((g) => ({ value: g, label: t(`pets.genders.${g}`) }))} />
          </Form.Item>
          <Form.Item name="dob" label={t('pets.dob')}>
            <DatePicker style={{ width: '100%' }} disabledDate={(d) => d.isAfter(dayjs())} />
          </Form.Item>
          <Form.Item name="weight_kg" label={t('pets.weight')}>
            <InputNumber min={0.01} max={999} step={0.1} addonAfter="kg" style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={!!vaccination}
        title={vaccination?.id ? t('pets.editVaccination') : t('pets.addVaccination')}
        onCancel={() => setVaccination(null)}
        onOk={() => vForm.submit()}
        confirmLoading={busy}
        destroyOnClose
      >
        <Form form={vForm} layout="vertical" onFinish={saveVaccination}>
          <Form.Item name="vaccine" label={t('pets.vaccine')} rules={[{ required: true, max: 100 }]}>
            <Input />
          </Form.Item>
          <Form.Item name="date_given" label={t('pets.dateGiven')} rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="next_due" label={t('pets.nextDue')}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="notes" label={t('pets.notes')} rules={[{ max: 500 }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
