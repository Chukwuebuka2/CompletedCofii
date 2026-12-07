import React, { useState } from 'react';
import { FolderLock, Upload, FileText, ExternalLink } from 'lucide-react';
import { api } from '../api';
import type { Job, StoredFile } from '../types';

interface VaultPanelProps {
  files: StoredFile[];
  jobs: Job[];
  onRefresh: () => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const VaultPanel: React.FC<VaultPanelProps> = ({ files, jobs, onRefresh }) => {
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      await api.uploadFile(file, selectedJobId ? Number(selectedJobId) : null);
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <FolderLock className="w-5 h-5 text-amber-600" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Inspection Evidence & Document Vault
            </h2>
            <p className="text-xs text-slate-500">
              Centralized storage for site photos, marine surveys, and loss reports.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white"
          >
            <option value="">Attach to Claim (Optional)</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.claimNo} — {j.name}
              </option>
            ))}
          </select>

          <label className="cursor-pointer inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition">
            <Upload className="w-3.5 h-3.5" />
            {uploading ? 'Uploading...' : 'Upload Document'}
            <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3 py-2 rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {files.map((file) => {
          const isImage = file.type.startsWith('image/');
          const linkedJob = file.jobId ? jobs.find((j) => j.id === file.jobId) : null;
          return (
            <div
              key={file.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm flex flex-col"
            >
              <div className="h-44 bg-slate-100 flex items-center justify-center overflow-hidden">
                {isImage ? (
                  <img
                    src={file.url}
                    alt={file.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <FileText className="w-10 h-10 text-slate-400" />
                )}
              </div>
              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-900 truncate" title={file.name}>
                    {file.name}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {formatBytes(file.size)} · {linkedJob ? linkedJob.claimNo : 'Unlinked'}
                  </div>
                </div>
                <a
                  href={file.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:text-amber-600"
                >
                  Open File <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
