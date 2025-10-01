'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';

interface ImportResult {
  success: boolean;
  row: number;
  assetTag?: string;
  error?: string;
  warnings?: string[];
}

interface ImportSummary {
  total: number;
  successful: number;
  failed: number;
}

export default function BulkImport({ onSuccess }: { onSuccess?: () => void }) {
  const { data: session } = useSession();
  const [file, setFile] = useState<File | null>(null);
  const [jsonData, setJsonData] = useState('');
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState<ImportResult[] | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'file' | 'json'>('file');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError('');

      // Read file content
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        if (selectedFile.name.endsWith('.csv')) {
          // Parse CSV to JSON
          parseCSV(text);
        } else if (selectedFile.name.endsWith('.json')) {
          setJsonData(text);
        }
      };
      reader.readAsText(selectedFile);
    }
  };

  const parseCSV = (csv: string) => {
    const lines = csv.split('\n');
    const headers = lines[0].split(',').map((h) => h.trim());

    const assets = [];
    for (let i = 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;

      const values = lines[i].split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
      const asset: any = {};

      headers.forEach((header, index) => {
        if (values[index]) {
          asset[header] = values[index];
        }
      });

      assets.push(asset);
    }

    setJsonData(JSON.stringify(assets, null, 2));
  };

  const handleImport = async () => {
    setError('');
    setResults(null);
    setSummary(null);
    setImporting(true);

    try {
      let assets;
      if (mode === 'json') {
        assets = JSON.parse(jsonData);
      } else {
        assets = JSON.parse(jsonData);
      }

      if (!Array.isArray(assets)) {
        throw new Error('Data must be an array of assets');
      }

      const response = await fetch('/api/assets/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ assets }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || result.data?.error || 'Import failed');
      }

      const importData = result.data || result;
      setResults(importData.results || []);
      setSummary(importData.summary || {});

      if (importData.summary?.failed === 0 && onSuccess) {
        setTimeout(() => {
          onSuccess();
        }, 2000);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = async (format: 'json' | 'csv') => {
    try {
      const response = await fetch(`/api/assets/import/template?format=${format}`);

      if (format === 'csv') {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'asset-import-template.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      } else {
        const result = await response.json();
        const json = JSON.stringify(data.template, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'asset-import-template.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error downloading template:', error);
      alert('Failed to download template');
    }
  };

  const isAuthorized = ['IT_STAFF', 'ADMIN'].includes(session?.user?.role || '');

  if (!isAuthorized) {
    return (
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <p className="text-red-400">You do not have permission to import assets.</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
      <h2 className="text-2xl font-bold text-white mb-6">Bulk Import Assets</h2>

      {/* Download Template */}
      <div className="mb-6 bg-gray-900 rounded-lg p-4 border border-gray-700">
        <h3 className="text-lg font-semibold text-white mb-3">1. Download Template</h3>
        <div className="flex gap-3">
          <button
            onClick={() => downloadTemplate('csv')}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded"
          >
            Download CSV Template
          </button>
          <button
            onClick={() => downloadTemplate('json')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded"
          >
            Download JSON Template
          </button>
        </div>
      </div>

      {/* Mode Selection */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-white mb-3">2. Choose Import Method</h3>
        <div className="flex gap-3">
          <button
            onClick={() => setMode('file')}
            className={`px-4 py-2 rounded ${
              mode === 'file'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Upload File
          </button>
          <button
            onClick={() => setMode('json')}
            className={`px-4 py-2 rounded ${
              mode === 'json'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Paste JSON
          </button>
        </div>
      </div>

      {/* Upload/Paste */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-white mb-3">3. {mode === 'file' ? 'Upload File' : 'Paste JSON Data'}</h3>
        {mode === 'file' ? (
          <div>
            <input
              type="file"
              accept=".csv,.json"
              onChange={handleFileChange}
              className="block w-full text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
            />
            {file && <p className="mt-2 text-sm text-gray-400">File loaded: {file.name}</p>}
          </div>
        ) : (
          <textarea
            value={jsonData}
            onChange={(e) => setJsonData(e.target.value)}
            placeholder='Paste JSON array here, e.g., [{"name": "Laptop", "category": "LAPTOP", ...}]'
            className="w-full h-64 px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white font-mono text-sm"
          />
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 bg-red-900/50 border border-red-500 text-red-200 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Import Button */}
      <button
        onClick={handleImport}
        disabled={importing || !jsonData}
        className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
      >
        {importing ? 'Importing...' : 'Import Assets'}
      </button>

      {/* Results */}
      {summary && (
        <div className="mt-6">
          <h3 className="text-lg font-semibold text-white mb-3">Import Results</h3>

          {/* Summary */}
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="bg-gray-900 rounded-lg p-4 border border-gray-700">
              <p className="text-gray-400 text-sm">Total</p>
              <p className="text-2xl font-bold text-white">{summary.total}</p>
            </div>
            <div className="bg-green-900/30 rounded-lg p-4 border border-green-600">
              <p className="text-green-400 text-sm">Successful</p>
              <p className="text-2xl font-bold text-green-200">{summary.successful}</p>
            </div>
            <div className="bg-red-900/30 rounded-lg p-4 border border-red-600">
              <p className="text-red-400 text-sm">Failed</p>
              <p className="text-2xl font-bold text-red-200">{summary.failed}</p>
            </div>
          </div>

          {/* Detailed Results */}
          {results && results.length > 0 && (
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-900 sticky top-0">
                  <tr>
                    <th className="px-4 py-2 text-left text-gray-400">Row</th>
                    <th className="px-4 py-2 text-left text-gray-400">Status</th>
                    <th className="px-4 py-2 text-left text-gray-400">Asset Tag</th>
                    <th className="px-4 py-2 text-left text-gray-400">Message</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((result, index) => (
                    <tr
                      key={index}
                      className={`border-t border-gray-700 ${
                        result.success ? 'bg-green-900/10' : 'bg-red-900/10'
                      }`}
                    >
                      <td className="px-4 py-2 text-white">{result.row}</td>
                      <td className="px-4 py-2">
                        <span
                          className={`px-2 py-1 rounded text-xs ${
                            result.success
                              ? 'bg-green-600 text-white'
                              : 'bg-red-600 text-white'
                          }`}
                        >
                          {result.success ? 'Success' : 'Failed'}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-white">{result.assetTag || '-'}</td>
                      <td className="px-4 py-2 text-gray-300">
                        {result.error || (result.warnings && result.warnings.length > 0
                          ? `⚠️ ${result.warnings.join(', ')}`
                          : 'Imported successfully')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
