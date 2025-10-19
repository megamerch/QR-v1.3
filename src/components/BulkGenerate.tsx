import { useState } from 'react';
import { Upload, Download, FileText, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { generateShortCode } from '../utils/qrHelpers';

interface BulkGenerateProps {
  onComplete: () => void;
}

export function BulkGenerate({ onComplete }: BulkGenerateProps) {
  const [urls, setUrls] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{ success: number; failed: number } | null>(null);
  const [error, setError] = useState('');

  const handleBulkGenerate = async () => {
    setError('');
    setResults(null);
    setLoading(true);

    try {
      const urlList = urls
        .split('\n')
        .map(url => url.trim())
        .filter(url => url.length > 0);

      if (urlList.length === 0) {
        setError('Please enter at least one URL');
        setLoading(false);
        return;
      }

      let successCount = 0;
      let failedCount = 0;

      for (const url of urlList) {
        try {
          const shortCode = generateShortCode();

          const { error: insertError } = await supabase
            .from('qr_codes')
            .insert({
              short_code: shortCode,
              qr_type: 'url',
              content: { url },
              color: '#000000',
              bg_color: '#ffffff',
              size: 300,
              error_level: 'M',
              is_active: true
            });

          if (insertError) {
            failedCount++;
          } else {
            successCount++;
          }
        } catch {
          failedCount++;
        }
      }

      setResults({ success: successCount, failed: failedCount });
      if (successCount > 0) {
        onComplete();
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (file.name.endsWith('.csv')) {
        const lines = text.split('\n').slice(1);
        const extractedUrls = lines
          .map(line => {
            const match = line.match(/^"?([^",]+)"?/);
            return match ? match[1].trim() : '';
          })
          .filter(url => url.length > 0);
        setUrls(extractedUrls.join('\n'));
      } else {
        setUrls(text);
      }
    };
    reader.readAsText(file);
  };

  const downloadTemplate = () => {
    const csvContent = 'URL\nhttps://example.com\nhttps://another-example.com';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'qr-urls-template.csv';
    link.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 flex items-center gap-2">
            <Upload className="w-6 h-6 text-blue-600" />
            Bulk Generate QR Codes
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Upload multiple URLs to generate QR codes in batch
          </p>
        </div>
        <button
          onClick={downloadTemplate}
          className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors text-sm font-medium"
        >
          <Download className="w-4 h-4" />
          CSV Template
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {results && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-green-800">
            <p className="font-medium mb-1">Bulk generation completed</p>
            <p>Successfully created: {results.success} QR codes</p>
            {results.failed > 0 && <p>Failed: {results.failed} QR codes</p>}
          </div>
        </div>
      )}

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Upload CSV or Text File
          </label>
          <div className="relative">
            <input
              type="file"
              accept=".csv,.txt"
              onChange={handleFileUpload}
              className="hidden"
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              className="flex items-center justify-center gap-2 w-full px-4 py-3 border-2 border-dashed border-slate-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors cursor-pointer"
            >
              <FileText className="w-5 h-5 text-slate-400" />
              <span className="text-sm text-slate-600">
                Click to upload CSV or TXT file
              </span>
            </label>
          </div>
        </div>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-300"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white text-slate-500">or paste URLs</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            URLs (one per line)
          </label>
          <textarea
            value={urls}
            onChange={(e) => setUrls(e.target.value)}
            placeholder="https://example.com&#10;https://another-example.com&#10;https://third-example.com"
            className="w-full h-48 px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm resize-none"
          />
        </div>

        <button
          onClick={handleBulkGenerate}
          disabled={loading || !urls.trim()}
          className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Upload className="w-5 h-5" />
              Generate QR Codes
            </>
          )}
        </button>
      </div>
    </div>
  );
}
