import { useState, useCallback } from 'react';
import { parseMemberFile, type MemberType } from './memberFileParser';

export interface UseMemberFileUploadReturn {
  handleFileChange: (file: File) => Promise<void>;
  error: string | null;
  isLoading: boolean;
  clearError: () => void;
}

export function useMemberFileUpload(
  memberType: MemberType,
  onSuccess: (rows: Record<string, string>[], fileName: string) => void,
  onExistingFileType?: (file: File) => void
): UseMemberFileUploadReturn {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleFileChange = useCallback(
    async (file: File) => {
      if (!file) return;

      setError(null);

      const ext = file.name.split('.').pop()?.toLowerCase();
      const isWordDoc = ext === 'doc' || ext === 'docx';

      if (!isWordDoc) {
        if (onExistingFileType) {
          onExistingFileType(file);
        } else {
          setError(`File type ".${ext}" is not supported. Please upload a .doc or .docx file.`);
        }
        return;
      }

      setIsLoading(true);
      try {
        const result = await parseMemberFile(file, memberType);

        if (!result.valid) {
          setError(result.error);
          return;
        }

        onSuccess(result.rows, file.name);
      } catch (err) {
        setError('An unexpected error occurred while reading the file. Please try again.');
        console.error('[useMemberFileUpload]', err);
      } finally {
        setIsLoading(false);
      }
    },
    [memberType, onSuccess, onExistingFileType]
  );

  const clearError = useCallback(() => setError(null), []);

  return { handleFileChange, error, isLoading, clearError };
}
