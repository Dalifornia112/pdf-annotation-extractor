import React, { useMemo, useCallback, useState } from 'react';
import { Table, Input, Button, Tag, Tooltip, message, Checkbox } from 'antd';
import { CopyOutlined, ReloadOutlined } from '@ant-design/icons';
import type { TableColumnType } from 'antd';
import { Annotation, AnnotationType } from '../types/annotation';

interface AnnotationTableProps {
  annotations: Annotation[];
  loading?: boolean;
  onReset?: () => void;
}

const typeColors: Record<AnnotationType, string> = {
  highlight: 'gold',
  comment: 'blue',
  text: 'green',
  stamp: 'red',
  other: 'default',
};

const typeLabels: Record<AnnotationType, string> = {
  highlight: '高亮',
  comment: '批注',
  text: '文本',
  stamp: '印章',
  other: '其他',
};

const allTypes: AnnotationType[] = ['highlight', 'comment', 'text', 'stamp', 'other'];

function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  // PDF date format: D:YYYYMMDDHHmmSSOHH'mm' or similar
  // Example: D:20260305094356+01'00'
  const match = dateStr.match(/D:(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/);
  if (match) {
    const [, year, month, day, hour, minute, second] = match;
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
  }
  // Try to clean up other formats
  const cleaned = dateStr.replace(/[D:']/g, '').substring(0, 14);
  if (cleaned.length === 14) {
    return `${cleaned.substring(0, 4)}-${cleaned.substring(4, 6)}-${cleaned.substring(6, 8)} ${cleaned.substring(8, 10)}:${cleaned.substring(10, 12)}:${cleaned.substring(12, 14)}`;
  }
  return dateStr;
}

export const AnnotationTable: React.FC<AnnotationTableProps> = ({
  annotations,
  loading,
  onReset,
}) => {
  const [selectedTypes, setSelectedTypes] = useState<AnnotationType[]>([]);
  const [selectedAuthors, setSelectedAuthors] = useState<string[]>([]);
  const [contentSearch, setContentSearch] = useState('');
  const [showAll, setShowAll] = useState(false);

  const uniqueAuthors = useMemo(() => {
    const authors = annotations.map((ann) => ann.author).filter(Boolean) as string[];
    return [...new Set(authors)].sort();
  }, [annotations]);

  const handleTypeToggle = (type: AnnotationType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const handleAuthorToggle = (author: string) => {
    setSelectedAuthors((prev) =>
      prev.includes(author) ? prev.filter((a) => a !== author) : [...prev, author]
    );
  };

  const filteredData = useMemo(() => {
    return annotations.filter((ann) => {
      const matchesType = selectedTypes.length === 0 || selectedTypes.includes(ann.type);
      const matchesAuthor = selectedAuthors.length === 0 || (ann.author && selectedAuthors.includes(ann.author));
      const matchesSearch =
        !contentSearch ||
        ann.content.toLowerCase().includes(contentSearch.toLowerCase()) ||
        (ann.author?.toLowerCase().includes(contentSearch.toLowerCase()) ?? false);
      return matchesType && matchesAuthor && matchesSearch;
    });
  }, [annotations, selectedTypes, selectedAuthors, contentSearch]);

  const handleCopyToClipboard = useCallback(() => {
    const headers = ['页码', '类型', '内容', '作者', '创建时间'];
    const rows = filteredData.map((ann) => [
      ann.page.toString(),
      typeLabels[ann.type],
      ann.content.replace(/"/g, '""'),
      ann.author || '',
      formatDate(ann.createdAt || ''),
    ]);

    const tsv = [headers.join('\t'), ...rows.map((r) => r.join('\t'))].join('\n');

    navigator.clipboard
      .writeText(tsv)
      .then(() => message.success(`已复制 ${filteredData.length} 条注释到剪贴板`))
      .catch(() => message.error('复制失败，请重试'));
  }, [filteredData]);

  const columns: TableColumnType<Annotation>[] = useMemo(
    () => [
      {
        title: '页码',
        dataIndex: 'page',
        key: 'page',
        width: 60,
        sorter: (a, b) => a.page - b.page,
      },
      {
        title: '类型',
        dataIndex: 'type',
        key: 'type',
        width: 80,
        render: (type: AnnotationType) => (
          <Tag color={typeColors[type]}>{typeLabels[type]}</Tag>
        ),
      },
      {
        title: '内容',
        dataIndex: 'content',
        key: 'content',
        ellipsis: true,
        render: (content: string) => (
          <Tooltip title={content}>
            <span>{content}</span>
          </Tooltip>
        ),
      },
      {
        title: '作者',
        dataIndex: 'author',
        key: 'author',
        width: 100,
        ellipsis: true,
      },
      {
        title: '创建时间',
        dataIndex: 'createdAt',
        key: 'createdAt',
        width: 150,
        ellipsis: true,
        render: (createdAt: string) => formatDate(createdAt),
      },
    ],
    []
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 items-center justify-between">
        <div className="flex gap-4 items-center flex-wrap">
          <Input
            placeholder="搜索内容或作者"
            value={contentSearch}
            onChange={(e) => setContentSearch(e.target.value)}
            className="w-48"
            allowClear
          />
          <div className="flex items-center gap-3">
            <span className="text-gray-500 text-sm whitespace-nowrap">类型：</span>
            {allTypes.map((type) => (
              <Checkbox
                key={type}
                checked={selectedTypes.includes(type)}
                onChange={() => handleTypeToggle(type)}
              >
                <Tag color={typeColors[type]} className="m-0">
                  {typeLabels[type]}
                </Tag>
              </Checkbox>
            ))}
          </div>
          {uniqueAuthors.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-gray-500 text-sm whitespace-nowrap">作者：</span>
              {uniqueAuthors.map((author) => (
                <Checkbox
                  key={author}
                  checked={selectedAuthors.includes(author)}
                  onChange={() => handleAuthorToggle(author)}
                >
                  <span className="text-sm">{author}</span>
                </Checkbox>
              ))}
            </div>
          )}
          <span className="text-gray-500 text-sm">
            共 {filteredData.length} 条注释
          </span>
        </div>
        <div className="flex gap-2">
          <Button icon={<CopyOutlined />} onClick={handleCopyToClipboard} disabled={filteredData.length === 0}>
            复制到 Excel
          </Button>
          <Button onClick={() => setShowAll(!showAll)} disabled={filteredData.length === 0}>
            {showAll ? '启用分页' : '显示全部'}
          </Button>
          {onReset && (
            <Button icon={<ReloadOutlined />} onClick={onReset}>
              重新上传
            </Button>
          )}
        </div>
      </div>

      <Table
        columns={columns}
        dataSource={filteredData}
        rowKey="id"
        loading={loading}
        pagination={showAll ? false : {
          defaultPageSize: 20,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50', '100'],
          showTotal: (total, range) => `${range[0]}-${range[1]} 共 ${total} 条`,
        }}
        size="small"
        scroll={{ x: 800 }}
      />
    </div>
  );
};