// "CSV" and "Print / PDF" buttons for a table or chart.
//   getRows : () => rows or a Promise of rows (a list page fetches every row with the current filters)

import { useState } from 'react';
import { App, Button, Space, Tooltip } from 'antd';
import { DownloadOutlined, PrinterOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { downloadCsv, printSection } from '../utils/exporting';

export default function ExportButtons({ filename, columns, getRows, printId, size = 'middle' }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [busy, setBusy] = useState(false);

  const exportCsv = async () => {
    setBusy(true);
    try {
      const rows = await getRows();
      downloadCsv(filename, columns, rows);
    } catch (err) {
      message.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Space className="no-print" size={4}>
      {columns && getRows && (
        <Tooltip title={t('export.csvHint')}>
          <Button size={size} icon={<DownloadOutlined />} loading={busy} onClick={exportCsv}>
            CSV
          </Button>
        </Tooltip>
      )}
      <Tooltip title={t('export.printHint')}>
        <Button size={size} icon={<PrinterOutlined />} onClick={() => printSection(printId)}>
          {t('export.print')}
        </Button>
      </Tooltip>
    </Space>
  );
}
