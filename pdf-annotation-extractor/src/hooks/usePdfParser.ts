import { useState, useCallback } from 'react';
import { extractAnnotations } from '../utils/pdfExtractor';
import { Annotation } from '../types/annotation';

interface UsePdfParserReturn {
  annotations: Annotation[];
  loading: boolean;
  error: string | null;
  parseFile: (file: File) => Promise<void>;
  reset: () => void;
}

export function usePdfParser(): UsePdfParserReturn {
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parseFile = useCallback(async (file: File) => {
    setLoading(true);
    setError(null);

    try {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        throw new Error('请上传 PDF 文件');
      }

      const result = await extractAnnotations(file);
      setAnnotations(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : '解析 PDF 时发生错误');
      setAnnotations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setAnnotations([]);
    setError(null);
    setLoading(false);
  }, []);

  return { annotations, loading, error, parseFile, reset };
}