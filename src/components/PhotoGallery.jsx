// Photos of a listing / post / adoption animal , each with a delete button.

import { Button, Empty, Image, Popconfirm, Space } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { photoUrl } from '../api/client';

export default function PhotoGallery({ photos, onDelete }) {
  const { t } = useTranslation();
  if (!photos || photos.length === 0) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('common.noPhotos')} />;
  return (
    <Image.PreviewGroup>
      <Space wrap size={12}>
        {photos.map((p) => (
          <div key={p.id} style={{ position: 'relative' }}>
            <Image src={photoUrl(p.url)} width={120} height={120} style={{ objectFit: 'cover', borderRadius: 8 }} />
            {onDelete && (
              <Popconfirm title={t('common.deletePhotoConfirm')} onConfirm={() => onDelete(p.id)}>
                <Button
                  className="no-print"
                  danger
                  size="small"
                  shape="circle"
                  icon={<DeleteOutlined />}
                  style={{ position: 'absolute', top: 4, right: 4 }}
                />
              </Popconfirm>
            )}
          </div>
        ))}
      </Space>
    </Image.PreviewGroup>
  );
}
