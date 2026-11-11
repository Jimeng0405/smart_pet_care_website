// A11 : app configuration -> turn app sections on / off with a message , maintenance mode.
// The backend answers 503 + the message for a section that is off ; the app shows it.

import { useEffect, useState } from 'react';
import { Alert, App, Button, Card, Form, Input, Skeleton, Space, Switch, Table, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';

export default function SettingsPage() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [settings, setSettings] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState(null);
  const [maintenanceForm] = Form.useForm();

  useEffect(() => {
    api
      .get('/settings')
      .then((s) => {
        setSettings(s);
        maintenanceForm.setFieldsValue(s.maintenance);
      })
      .catch((err) => message.error(err.message));
  }, [maintenanceForm, message]);

  if (!settings) return <Skeleton active />;

  const save = async (key, body, label) => {
    setBusy(label);
    try {
      const s = await api.put(`/settings/${key}`, body);
      setSettings(s);
      if (key === 'maintenance') maintenanceForm.setFieldsValue(s.maintenance);
      message.success(t('common.saved'));
    } catch (err) {
      message.error(err.message);
    } finally {
      setBusy(null);
    }
  };

  const rows = settings.feature_names.map((name) => ({ name, ...settings.features[name] }));

  return (
    <div>
      <div className="page-header">
        <h2>{t('menu.settings')}</h2>
      </div>

      <Card title={t('settings.maintenance')} style={{ marginBottom: 16 }}>
        {settings.maintenance.enabled && <Alert type="error" showIcon message={t('settings.maintenanceOn')} style={{ marginBottom: 16 }} />}
        <Form
          form={maintenanceForm}
          layout="vertical"
          style={{ maxWidth: 560 }}
          onFinish={(values) => save('maintenance', values, 'maintenance')}
        >
          <Form.Item name="enabled" label={t('settings.maintenanceMode')} valuePropName="checked" extra={t('settings.maintenanceHint')}>
            <Switch />
          </Form.Item>
          <Form.Item name="message" label={t('settings.message')} rules={[{ required: true, max: 300 }]}>
            <Input.TextArea rows={2} showCount maxLength={300} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={busy === 'maintenance'}>{t('common.save')}</Button>
        </Form>
      </Card>

      <Card title={t('settings.features')}>
        <Alert type="info" showIcon message={t('settings.featuresHint')} style={{ marginBottom: 16 }} />
        <Table
          rowKey="name"
          pagination={false}
          dataSource={rows}
          scroll={{ x: 'max-content' }}
          columns={[
            { title: t('settings.section'), dataIndex: 'name', render: (v) => <strong>{t(`settings.featureNames.${v}`)}</strong> },
            {
              title: t('settings.on'),
              dataIndex: 'enabled',
              render: (v, row) => (
                <Space>
                  <Switch checked={v} loading={busy === row.name} onChange={(enabled) => save('features', { [row.name]: { enabled } }, row.name)} />
                  {v ? <Tag color="green">{t('settings.onTag')}</Tag> : <Tag color="red">{t('settings.offTag')}</Tag>}
                </Space>
              ),
            },
            {
              title: t('settings.message'),
              key: 'message',
              render: (_, row) => (
                <Space.Compact style={{ width: 420, maxWidth: '100%' }}>
                  <Input
                    placeholder={t('settings.messagePlaceholder')}
                    maxLength={300}
                    value={drafts[row.name] ?? row.message}
                    onChange={(e) => setDrafts((d) => ({ ...d, [row.name]: e.target.value }))}
                  />
                  <Button
                    disabled={drafts[row.name] === undefined || drafts[row.name] === row.message}
                    loading={busy === `${row.name}-msg`}
                    onClick={async () => {
                      await save('features', { [row.name]: { message: drafts[row.name] } }, `${row.name}-msg`);
                      setDrafts((d) => {
                        const next = { ...d };
                        delete next[row.name];
                        return next;
                      });
                    }}
                  >
                    {t('common.save')}
                  </Button>
                </Space.Compact>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
