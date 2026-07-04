import type { ThemeConfig } from 'antd';

const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: '#1d2c5b',
    colorInfo: '#1d2c5b',
    colorSuccess: '#1d7a85',
    colorWarning: '#f59e0b',
    colorError: '#c41f25',
    colorLink: '#1d2c5b',
    borderRadius: 8,
    fontSize: 14,
  },
  components: {
    Layout: {
      headerBg: '#ffffff',
      siderBg: '#101a3a',
      headerHeight: 56,
    },
    Menu: {
      darkItemBg: '#132048',
      darkItemSelectedBg: '#1d2c5b',
      darkItemSelectedColor: '#ffffff',
      itemHeight: 44,
    },
    Button: {
      colorPrimary: '#1d2c5b',
      colorPrimaryHover: '#24356d',
      colorPrimaryActive: '#172248',
      borderRadius: 6,
    },
  },
};

export default antdTheme;

