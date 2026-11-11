// A10 : PetBot
//   FAQs : create , edit , reorder , activate / deactivate , delete (they are also the suggested questions)
//   Settings : AI on / off + fallback message , daily AI question limit , suggested questions shown
//   Usage : AI questions per day , users who asked , FAQ answers

import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  App,
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Statistic,
  Switch,
  Table,
  Tabs,
  Tag,
} from 'antd';
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import ExportButtons from '../components/ExportButtons';
import { SpeciesText } from '../components/Tags';
import { SPECIES } from '../utils/format';
import { useChartTheme } from '../components/chartTheme';

function FaqsTab() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null); // {} = new , a row = edit
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setFaqs(await api.get('/faqs'));
    } catch (err) {
      message.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    load();
  }, [load]);

  const call = async (fn, okMsg) => {
    try {
      await fn();
      message.success(okMsg);
      load();
      return true;
    } catch (err) {
      message.error(err.message);
      return false;
    }
  };

  const move = (index, delta) => {
    const ids = faqs.map((f) => f.id);
    const [item] = ids.splice(index, 1);
    ids.splice(index + delta, 0, item);
    call(() => api.put('/faqs/order', { ids }), t('market.orderSaved'));
  };

  const submit = async (values) => {
    const body = { ...values, species: values.species || null };
    const done = editing.id
      ? await call(() => api.patch(`/faqs/${editing.id}`, body), t('common.saved'))
      : await call(() => api.post('/faqs', body), t('common.saved'));
    if (done) setEditing(null);
  };

  return (
    <div id="ai-faqs">
      <Alert type="info" showIcon message={t('ai.faqHint')} style={{ marginBottom: 12 }} className="no-print" />
      <div className="filters no-print">
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            form.setFieldsValue({ question: '', answer: '', species: null, is_active: true });
            setEditing({});
          }}
        >
          {t('ai.addFaq')}
        </Button>
        <div style={{ flex: 1 }} />
        <ExportButtons
          filename="faqs"
          getRows={() => faqs}
          printId="ai-faqs"
          columns={[
            { title: '#', key: 'sort_order' },
            { title: t('ai.question'), key: 'question' },
            { title: t('ai.answer'), key: 'answer' },
            { title: t('pets.species'), key: 'species' },
            { title: t('ai.active'), key: 'is_active' },
            { title: t('ai.timesUsed'), key: 'times_used' },
          ]}
        />
      </div>
      <Table
        rowKey="id"
        loading={loading}
        dataSource={faqs}
        pagination={false}
        scroll={{ x: 'max-content' }}
        expandable={{ expandedRowRender: (f) => <div style={{ whiteSpace: 'pre-wrap' }}>{f.answer}</div> }}
        columns={[
          { title: '#', key: 'i', width: 50, render: (_, __, i) => i + 1 },
          { title: t('ai.question'), dataIndex: 'question' },
          { title: t('pets.species'), dataIndex: 'species', render: (v) => (v ? <SpeciesText value={v} /> : <Tag>{t('ai.allSpecies')}</Tag>) },
          { title: t('ai.timesUsed'), dataIndex: 'times_used' },
          {
            title: t('ai.active'),
            dataIndex: 'is_active',
            render: (v, f) => <Switch size="small" checked={v} onChange={(is_active) => call(() => api.patch(`/faqs/${f.id}`, { is_active }), t('common.saved'))} />,
          },
          {
            title: '',
            key: 'actions',
            className: 'no-print',
            render: (_, f, i) => (
              <Space>
                <Button size="small" icon={<ArrowUpOutlined />} disabled={i === 0} onClick={() => move(i, -1)} />
                <Button size="small" icon={<ArrowDownOutlined />} disabled={i === faqs.length - 1} onClick={() => move(i, 1)} />
                <Button size="small" icon={<EditOutlined />} onClick={() => { form.setFieldsValue(f); setEditing(f); }} />
                <Popconfirm title={t('ai.deleteFaqConfirm')} okButtonProps={{ danger: true }} onConfirm={() => call(() => api.del(`/faqs/${f.id}`), t('common.deleted'))}>
                  <Button size="small" danger icon={<DeleteOutlined />} />
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />
      <Modal
        open={!!editing}
        width={640}
        title={editing?.id ? t('ai.editFaq') : t('ai.addFaq')}
        onCancel={() => setEditing(null)}
        onOk={() => form.submit()}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={submit}>
          <Form.Item name="question" label={t('ai.question')} rules={[{ required: true, min: 3, max: 200 }]}>
            <Input showCount maxLength={200} />
          </Form.Item>
          <Form.Item name="answer" label={t('ai.answer')} rules={[{ required: true, max: 5000 }]}>
            <Input.TextArea rows={6} />
          </Form.Item>
          <Form.Item name="species" label={t('pets.species')}>
            <Select allowClear placeholder={t('ai.allSpecies')} options={SPECIES.map((s) => ({ value: s, label: t(`species.${s}`) }))} />
          </Form.Item>
          <Form.Item name="is_active" label={t('ai.active')} valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

function SettingsTab() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const enabled = Form.useWatch('enabled', form);

  useEffect(() => {
    api.get('/settings').then((s) => form.setFieldsValue(s.ai)).catch((err) => message.error(err.message));
  }, [form, message]);

  const save = async (values) => {
    setBusy(true);
    try {
      const s = await api.put('/settings/ai', values);
      form.setFieldsValue(s.ai);
      message.success(t('common.saved'));
    } catch (err) {
      message.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Form form={form} layout="vertical" onFinish={save} style={{ maxWidth: 560 }}>
      <Form.Item name="enabled" label={t('ai.aiEnabled')} valuePropName="checked" extra={t('ai.aiEnabledHint')}>
        <Switch />
      </Form.Item>
      {enabled === false && <Alert type="warning" showIcon message={t('ai.aiOffBanner')} style={{ marginBottom: 16 }} />}
      <Form.Item name="fallback_message" label={t('ai.fallback')} extra={t('ai.fallbackHint')} rules={[{ required: true, max: 300 }]}>
        <Input.TextArea rows={3} showCount maxLength={300} />
      </Form.Item>
      <Form.Item name="daily_limit" label={t('ai.dailyLimit')} extra={t('ai.dailyLimitHint')} rules={[{ required: true }]}>
        <InputNumber min={0} max={1000} style={{ width: 200 }} />
      </Form.Item>
      <Form.Item name="suggested_count" label={t('ai.suggestedCount')} extra={t('ai.suggestedCountHint')} rules={[{ required: true }]}>
        <InputNumber min={0} max={20} style={{ width: 200 }} />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={busy}>{t('common.save')}</Button>
    </Form>
  );
}

function UsageTab() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [range, setRange] = useState([dayjs().subtract(29, 'day'), dayjs()]);
  const [usage, setUsage] = useState(null);

  useEffect(() => {
    api
      .get('/ai/usage', { from: range[0].format('YYYY-MM-DD'), to: range[1].format('YYYY-MM-DD') })
      .then(setUsage)
      .catch((err) => message.error(err.message));
  }, [range, message]);

  const ct = useChartTheme();
  const csvColumns = [
    { title: t('common.date'), key: 'day' },
    { title: t('ai.aiQuestions'), key: 'ai_questions' },
    { title: t('ai.usersAsked'), key: 'users' },
    { title: t('ai.faqAnswers'), key: 'faq_answers' },
  ];

  return (
    <div id="ai-usage">
      <div className="filters">
        <DatePicker.RangePicker className="no-print" value={range} allowClear={false} onChange={(v) => v && setRange(v)} />
        <div style={{ flex: 1 }} />
        <ExportButtons filename="ai-usage" columns={csvColumns} getRows={() => usage?.days || []} printId="ai-usage" />
      </div>
      {usage && (
        <>
          <div className="stat-grid">
            <Card size="small"><Statistic title={t('ai.aiQuestions')} value={usage.totals.ai_questions} /></Card>
            <Card size="small"><Statistic title={t('ai.faqAnswers')} value={usage.totals.faq_answers} /></Card>
            <Card size="small"><Statistic title={t('ai.hitLimit')} value={usage.totals.users_hit_limit} /></Card>
          </div>
          <Card size="small" style={{ marginBottom: 16 }}>
            <div style={{ height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={usage.days} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barCategoryGap="24%" barGap={2}>
                  <CartesianGrid {...ct.grid} />
                  <XAxis dataKey="day" {...ct.xAxis} minTickGap={16} tickFormatter={(v) => dayjs(v).format('MM-DD')} />
                  <YAxis allowDecimals={false} {...ct.yAxis} />
                  <Tooltip {...ct.tooltip} labelFormatter={(v) => dayjs(v).format('YYYY-MM-DD')} />
                  <Legend {...ct.legend} verticalAlign="top" align="right" wrapperStyle={{ ...ct.legend.wrapperStyle, paddingTop: 0, paddingBottom: 8 }} />
                  <Bar dataKey="ai_questions" name={t('ai.aiQuestions')} fill={ct.colors.blue} radius={[4, 4, 0, 0]} maxBarSize={24} />
                  <Bar dataKey="faq_answers" name={t('ai.faqAnswers')} fill={ct.colors.orange} radius={[4, 4, 0, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Table
            rowKey="day"
            size="small"
            dataSource={[...usage.days].reverse()}
            pagination={{ pageSize: 10 }}
            columns={csvColumns.map((c) => ({ title: c.title, dataIndex: c.key }))}
          />
        </>
      )}
    </div>
  );
}

export default function AiPage() {
  const { t } = useTranslation();
  return (
    <div>
      <div className="page-header">
        <h2>{t('menu.ai')}</h2>
      </div>
      <Card>
        <Tabs
          destroyInactiveTabPane
          items={[
            { key: 'faqs', label: t('ai.faqs'), children: <FaqsTab /> },
            { key: 'settings', label: t('ai.settings'), children: <SettingsTab /> },
            { key: 'usage', label: t('ai.usage'), children: <UsageTab /> },
          ]}
        />
      </Card>
    </div>
  );
}
