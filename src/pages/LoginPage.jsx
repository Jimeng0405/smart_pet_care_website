// A1 : admin sign in (email + password , Firebase). No register page : admins are made with
// the backend script scripts/makeAdmin.js. Stays signed in after the tab / browser is closed until Logout.

import { useState } from 'react';
import { Alert, Button, Card, Form, Input, Select, Space, Typography } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { browserLocalPersistence, setPersistence } from 'firebase/auth';
import { auth } from '../firebase';
import { useAuth } from '../auth/AuthContext';
import { LANGUAGES } from '../i18n';

// Firebase error codes -> a message key
const FIREBASE_ERRORS = {
  'auth/invalid-credential': 'login.wrongPassword',
  'auth/wrong-password': 'login.wrongPassword',
  'auth/user-not-found': 'login.wrongPassword',
  'auth/invalid-email': 'login.invalidEmail',
  'auth/user-disabled': 'login.disabled',
  'auth/too-many-requests': 'login.tooMany',
  'auth/network-request-failed': 'login.network',
};

export default function LoginPage() {
  const { t, i18n } = useTranslation();
  const { login, error, setError } = useAuth();
  const [busy, setBusy] = useState(false);

  const submit = async ({ email, password }) => {
    setBusy(true);
    try {
      await setPersistence(auth, browserLocalPersistence);
      await login(email.trim(), password);
    } catch (err) {
      setError(FIREBASE_ERRORS[err.code] || err.message);
    } finally {
      setBusy(false);
    }
  };

  // error is a translation key (login.*) , 'notAdmin' or a backend message
  const errorText = error ? (error === 'notAdmin' ? t('login.notAdmin') : t(error, { defaultValue: error })) : null;

  return (
    <div className="login-page">
      <Card style={{ width: 380, maxWidth: '100%' }}>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div style={{ textAlign: 'center' }}>
            <img src="/favicon.svg" alt="" width={56} height={56} />
            <Typography.Title level={3} style={{ marginTop: 12, marginBottom: 4 }}>
              {t('app.title')}
            </Typography.Title>
            <Typography.Text type="secondary">{t('login.subtitle')}</Typography.Text>
          </div>
          {errorText && <Alert type="error" showIcon message={errorText} />}
          <Form layout="vertical" onFinish={submit} requiredMark={false}>
            <Form.Item
              name="email"
              label={t('login.email')}
              rules={[{ required: true, type: 'email', message: t('login.invalidEmail') }]}
            >
              <Input prefix={<MailOutlined />} autoComplete="username" />
            </Form.Item>
            <Form.Item name="password" label={t('login.password')} rules={[{ required: true, message: t('login.passwordRequired') }]}>
              <Input.Password prefix={<LockOutlined />} autoComplete="current-password" />
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={busy}>
              {t('login.signIn')}
            </Button>
          </Form>
          <Select
            value={i18n.resolvedLanguage}
            onChange={(lng) => i18n.changeLanguage(lng)}
            options={LANGUAGES}
            style={{ width: '100%' }}
          />
        </Space>
      </Card>
    </div>
  );
}
