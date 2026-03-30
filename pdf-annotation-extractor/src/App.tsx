import React, { useCallback } from 'react';
import { ConfigProvider, App as AntApp } from 'antd';
import { FilterOutlined } from '@ant-design/icons';
import { FileUploader } from './components/FileUploader';
import { AnnotationTable } from './components/AnnotationTable';
import { usePdfParser } from './hooks/usePdfParser';

const App: React.FC = () => {
  const { annotations, loading, error, parseFile, reset } = usePdfParser();

  const handleFileSelected = useCallback(
    (file: File) => {
      parseFile(file);
    },
    [parseFile]
  );

  const hasData = annotations.length > 0;

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#1890ff',
        },
      }}
    >
      <AntApp>
        <div className="min-h-screen bg-gray-50 py-8 px-4">
          <div className="max-w-6xl mx-auto">
            <header className="mb-8">
              <h1 className="text-3xl font-bold text-gray-800 mb-2">PDF 注释提取工具</h1>
              <p className="text-gray-500">
                上传 PDF 文件，提取并查看其中的高亮、批注、文本标注等内容
              </p>
            </header>

            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-600">
                {error}
              </div>
            )}

            {!hasData && !loading && !error && (
              <div className="mb-8">
                <FileUploader onFileSelected={handleFileSelected} disabled={loading} />
              </div>
            )}

            {(hasData || loading) && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <AnnotationTable
                  annotations={annotations}
                  loading={loading}
                  onReset={reset}
                />
              </div>
            )}

            {!hasData && !loading && (
              <div className="text-center py-12 text-gray-400">
                <FilterOutlined className="text-4xl mb-4" />
                <p>请上传 PDF 文件以开始提取注释</p>
              </div>
            )}
          </div>
        </div>
      </AntApp>
    </ConfigProvider>
  );
};

export default App;