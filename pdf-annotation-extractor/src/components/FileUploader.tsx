import React, { useCallback, useState } from 'react';
import { Upload, Button, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import type { UploadProps } from 'antd';

interface FileUploaderProps {
  onFileSelected: (file: File) => void;
  disabled?: boolean;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ onFileSelected, disabled }) => {
  const [dragging, setDragging] = useState(false);

  const handleChange: UploadProps['onChange'] = useCallback(
    (info: { file: { originFileObj?: File; status?: string } }) => {
      const file = info.file.originFileObj || info.file;
      if (file instanceof File) {
        if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
          message.error('请上传 PDF 文件');
          return;
        }
        onFileSelected(file);
      }
    },
    [onFileSelected]
  );

  const uploadProps: UploadProps = {
    accept: '.pdf',
    showUploadList: false,
    onChange: handleChange,
    disabled,
    beforeUpload: () => false,
  };

  return (
    <div
      className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
        dragging
          ? 'border-blue-500 bg-blue-50'
          : 'border-gray-300 hover:border-blue-400'
      } ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
      onDragEnter={() => setDragging(true)}
      onDragLeave={() => setDragging(false)}
      onDrop={() => setDragging(false)}
    >
      <Upload {...uploadProps}>
        <Button type="primary" icon={<UploadOutlined />} size="large" disabled={disabled}>
          选择 PDF 文件
        </Button>
      </Upload>
      <p className="mt-4 text-gray-500 text-sm">支持拖拽上传，或点击按钮选择文件</p>
    </div>
  );
};