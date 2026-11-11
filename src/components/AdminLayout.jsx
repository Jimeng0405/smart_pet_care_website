// Side menu + top bar (language , dark mode , signed in admin , sign out) around every page.

import { Suspense, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Avatar, Button, Drawer, Dropdown, Grid, Layout, Menu, Select, Space, Spin, Tooltip, Typography, theme } from 'antd';
import {
  AppstoreOutlined,
  BulbOutlined,
  DashboardOutlined,
  EnvironmentOutlined,
  HeartOutlined,
  LogoutOutlined,
  MenuOutlined,
  RobotOutlined,
  SettingOutlined,
  ShopOutlined,
  SmileOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { useThemeMode } from '../theme/ThemeContext';
import { LANGUAGES } from '../i18n';

const { Header, Sider, Content } = Layout;

export default function AdminLayout() {
  const { t, i18n } = useTranslation();
  const { admin, logout } = useAuth();
  const { mode, toggle } = useThemeMode();
  const navigate = useNavigate();
  const location = useLocation();
  const screens = Grid.useBreakpoint();
  const [collapsed, setCollapsed] = useState(false);
  // phones : the menu opens in a drawer from the header button
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isPhone = screens.md === false;
  const { token } = theme.useToken();

  const items = [
    { key: '/', icon: <DashboardOutlined />, label: t('menu.dashboard') },
    { key: '/users', icon: <TeamOutlined />, label: t('menu.users') },
    { key: '/pets', icon: <HeartOutlined />, label: t('menu.pets') },
    { key: '/sitters', icon: <SmileOutlined />, label: t('menu.sitters') },
    { key: '/places', icon: <EnvironmentOutlined />, label: t('menu.places') },
    { key: '/community', icon: <AppstoreOutlined />, label: t('menu.community') },
    { key: '/marketplace', icon: <ShopOutlined />, label: t('menu.marketplace') },
    { key: '/ai', icon: <RobotOutlined />, label: t('menu.ai') },
    { key: '/settings', icon: <SettingOutlined />, label: t('menu.settings') },
  ];
  // /users/12 -> /users
  const selected = `/${location.pathname.split('/')[1]}`;

  const menu = (
    <Menu
      mode="inline"
      theme={mode === 'dark' && !isPhone ? 'dark' : 'light'}
      selectedKeys={[selected]}
      items={items}
      onClick={({ key }) => {
        navigate(key);
        setDrawerOpen(false);
      }}
      style={{ borderInlineEnd: 'none' }}
    />
  );

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {isPhone ? (
        <Drawer
          placement="left"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          width={240}
          title={t('app.title')}
          styles={{ body: { padding: 0 } }}
        >
          {menu}
        </Drawer>
      ) : (
        <Sider
          breakpoint="lg"
          collapsible
          collapsed={collapsed}
          onCollapse={setCollapsed}
          theme={mode === 'dark' ? 'dark' : 'light'}
          width={230}
          style={{ borderRight: `1px solid ${token.colorBorderSecondary}` }}
        >
          <div style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 10, overflow: 'hidden' }}>
            <img src="/favicon.svg" alt="" width={32} height={32} />
            {!collapsed && (
              <Typography.Text strong style={{ whiteSpace: 'nowrap' }}>
                {t('app.title')}
              </Typography.Text>
            )}
          </div>
          {menu}
        </Sider>
      )}
      <Layout>
        <Header
          style={{
            background: token.colorBgContainer,
            padding: '0 16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          <div>
            {isPhone && <Button icon={<MenuOutlined />} onClick={() => setDrawerOpen(true)} aria-label="Menu" />}
          </div>
          <Space size="middle">
            <Select
              value={i18n.resolvedLanguage}
              onChange={(lng) => i18n.changeLanguage(lng)}
              options={LANGUAGES}
              style={{ width: 110 }}
              aria-label={t('app.language')}
            />
            <Tooltip title={mode === 'dark' ? t('app.lightMode') : t('app.darkMode')}>
              <Button shape="circle" icon={<BulbOutlined />} onClick={toggle} aria-label={t('app.darkMode')} />
            </Tooltip>
            <Dropdown
              menu={{
                items: [
                  { key: 'email', label: admin.email, disabled: true },
                  { type: 'divider' },
                  { key: 'logout', icon: <LogoutOutlined />, label: t('app.signOut'), danger: true },
                ],
                onClick: ({ key }) => key === 'logout' && logout(),
              }}
            >
              <Space style={{ cursor: 'pointer' }}>
                <Avatar src={admin.avatar} icon={<UserOutlined />} />
                {screens.sm && <span>{admin.name || admin.email}</span>}
              </Space>
            </Dropdown>
          </Space>
        </Header>
        <Content style={{ margin: screens.md ? 24 : 16 }}>
          <Suspense fallback={<Spin style={{ display: 'block', margin: 80 }} />}>
            <Outlet />
          </Suspense>
        </Content>
      </Layout>
    </Layout>
  );
}
