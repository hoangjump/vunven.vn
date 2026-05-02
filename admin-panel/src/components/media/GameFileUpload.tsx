'use client';

import { useState, useRef, useCallback } from 'react';
import { Upload, X, FileCode2, Loader2, CheckCircle, Globe, Copy, FolderUp } from 'lucide-react';
import { cn, getApiBaseUrl } from '@/lib/utils';

interface GameUploadResult {
  url: string;
  key: string;
  filename: string;
  size?: number;
  contentType?: string;
}

interface BatchUploadResult {
  files: GameUploadResult[];
  gameUrl: string;
  folder: string;
}

interface GameFileUploadProps {
  /** Current game URL */
  value?: string;
  /** Called when game URL changes (after upload or manual input) */
  onChange: (url: string) => void;
  /** Game name for folder organization */
  gameName?: string;
  className?: string;
}

/**
 * Game File Upload Component for Admin Panel
 * 
 * Supports:
 * 1. Single HTML file upload (simple games)
 * 2. Multi-file upload (HTML + JS + CSS + assets)
 * 3. Manual URL input (for externally hosted games)
 * 
 * Flow:
 * Admin uploads game file(s) → Backend stores on R2 CDN → 
 * Returns URL → Auto-set in gameConfig.gameUrl →
 * Events portal loads game in iframe
 */
export function GameFileUpload({
  value,
  onChange,
  gameName,
  className,
}: GameFileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<GameUploadResult[]>([]);
  const [mode, setMode] = useState<'upload' | 'url'>(value && !value.includes('cdn.vunven.vn') ? 'url' : 'upload');
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const multiFileInputRef = useRef<HTMLInputElement>(null);

  const handleSingleUpload = useCallback(async (file: File) => {
    const allowedTypes = [
      'text/html', 'application/javascript', 'text/javascript',
      'text/css', 'application/json', 'application/zip', 'application/x-zip-compressed',
    ];
    const allowedExts = ['.html', '.htm', '.js', '.css', '.json', '.zip'];

    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!allowedTypes.includes(file.type) && !allowedExts.includes(ext)) {
      setUploadError('Chỉ chấp nhận file HTML, JS, CSS, JSON hoặc ZIP');
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setUploadError('File quá lớn. Tối đa 50MB');
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (gameName) formData.append('gameName', gameName);

      let token: string | null = null;
      try {
        const storage = localStorage.getItem('admin-auth-storage');
        if (storage) { const parsed = JSON.parse(storage); token = parsed.state?.token || null; }
      } catch {}
      const response = await fetch(
        `${getApiBaseUrl()}/media/game`,
        {
          method: 'POST',
          body: formData,
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Upload failed');
      }

      const result = await response.json();
      const data = result.data as GameUploadResult;
      
      setUploadedFiles([data]);
      onChange(data.url);
    } catch (err: unknown) {
      setUploadError((err as Error).message || 'Không thể upload. Vui lòng thử lại.');
    } finally {
      setIsUploading(false);
    }
  }, [gameName, onChange]);

  const handleMultiUpload = useCallback(async (files: FileList) => {
    setIsUploading(true);
    setUploadError(null);

    try {
      const formData = new FormData();
      for (let i = 0; i < files.length; i++) {
        formData.append('files', files[i]);
      }
      if (gameName) formData.append('gameName', gameName);

      let token: string | null = null;
      try {
        const storage = localStorage.getItem('admin-auth-storage');
        if (storage) { const parsed = JSON.parse(storage); token = parsed.state?.token || null; }
      } catch {}
      const response = await fetch(
        `${getApiBaseUrl()}/media/game/batch`,
        {
          method: 'POST',
          body: formData,
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Upload failed');
      }

      const result = await response.json();
      const data = result.data as BatchUploadResult;

      setUploadedFiles(data.files);
      if (data.gameUrl) {
        onChange(data.gameUrl);
      }
    } catch (err: unknown) {
      setUploadError((err as Error).message || 'Không thể upload. Vui lòng thử lại.');
    } finally {
      setIsUploading(false);
    }
  }, [gameName, onChange]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length === 1) {
      handleSingleUpload(files[0]);
    } else if (files.length > 1) {
      handleMultiUpload(files);
    }
  }, [handleSingleUpload, handleMultiUpload]);

  const copyUrl = () => {
    if (value) {
      navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className={cn('space-y-3', className)}>
      {/* Mode switcher */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-0.5">
        <button
          type="button"
          onClick={() => setMode('upload')}
          className={cn(
            'flex-1 py-1.5 text-xs rounded-md font-medium transition-colors flex items-center justify-center gap-1',
            mode === 'upload' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
          )}
        >
          <Upload className="h-3 w-3" /> Upload file
        </button>
        <button
          type="button"
          onClick={() => setMode('url')}
          className={cn(
            'flex-1 py-1.5 text-xs rounded-md font-medium transition-colors flex items-center justify-center gap-1',
            mode === 'url' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
          )}
        >
          <Globe className="h-3 w-3" /> Nhập URL
        </button>
      </div>

      {mode === 'upload' ? (
        <>
          {/* Drop zone */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            className={cn(
              'border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer',
              isDragging ? 'border-emerald-400 bg-emerald-50' : 'border-gray-200 hover:border-gray-300',
              isUploading && 'opacity-50 pointer-events-none',
            )}
            onClick={() => fileInputRef.current?.click()}
          >
            {isUploading ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
                <p className="text-sm text-gray-500">Đang upload...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <FileCode2 className="h-8 w-8 text-gray-400" />
                <p className="text-sm text-gray-600">
                  Kéo thả file game vào đây hoặc <span className="text-emerald-600 font-medium">chọn file</span>
                </p>
                <p className="text-xs text-gray-400">HTML, JS, CSS, JSON, ZIP — Tối đa 50MB</p>
              </div>
            )}
          </div>

          {/* Hidden file inputs */}
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".html,.htm,.js,.css,.json,.zip"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleSingleUpload(file);
            }}
          />

          {/* Multi-file upload button */}
          <button
            type="button"
            onClick={() => multiFileInputRef.current?.click()}
            className="w-full py-2 text-xs rounded-lg border border-dashed border-gray-300 hover:border-gray-400 text-gray-500 flex items-center justify-center gap-1.5 transition-colors"
          >
            <FolderUp className="h-3.5 w-3.5" /> Upload nhiều file (HTML + JS + CSS + assets)
          </button>
          <input
            ref={multiFileInputRef}
            type="file"
            className="hidden"
            multiple
            accept=".html,.htm,.js,.css,.json,.png,.jpg,.gif,.svg,.mp3,.ogg,.wav,.woff,.woff2,.ttf,.wasm"
            onChange={(e) => {
              const files = e.target.files;
              if (files && files.length > 0) handleMultiUpload(files);
            }}
          />

          {/* Uploaded files list */}
          {uploadedFiles.length > 0 && (
            <div className="bg-green-50 rounded-lg p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-green-700 text-xs font-medium">
                <CheckCircle className="h-3.5 w-3.5" /> Đã upload {uploadedFiles.length} file
              </div>
              {uploadedFiles.map((f, i) => (
                <div key={i} className="text-[11px] text-green-600 font-mono truncate">
                  {f.filename} → {f.url}
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* URL mode */
        <input
          type="text"
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
          placeholder="https://cdn.vunven.vn/games/my-game/index.html"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {/* Current URL display */}
      {value && (
        <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-2">
          <Globe className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
          <span className="text-xs font-mono text-emerald-600 truncate flex-1">{value}</span>
          <button
            type="button"
            onClick={copyUrl}
            className="text-gray-400 hover:text-gray-600 flex-shrink-0"
            title="Copy URL"
          >
            {copied ? <CheckCircle className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => { onChange(''); setUploadedFiles([]); }}
            className="text-gray-400 hover:text-red-500 flex-shrink-0"
            title="Xóa"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Error */}
      {uploadError && (
        <div className="text-xs text-red-500 bg-red-50 rounded-lg p-2">
          {uploadError}
        </div>
      )}

      {/* Help text */}
      <div className="text-[11px] text-gray-400 space-y-0.5">
        <p>💡 Game HTML5 đơn giản: upload 1 file <code>.html</code> (có inline JS/CSS)</p>
        <p>💡 Game phức tạp: upload folder (index.html + game.js + assets/)</p>
        <p>💡 Game phải gửi kết quả qua: <code className="text-gray-500">window.parent.postMessage({'{'}type:&quot;GAME_END&quot;, score:100{'}'}, &quot;*&quot;)</code></p>
      </div>
    </div>
  );
}
