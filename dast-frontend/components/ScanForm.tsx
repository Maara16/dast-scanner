'use client';

import { useState } from 'react';
import { startScan } from '@/lib/api';

interface ScanFormProps {
  onScanStarted: (scanId: string) => void;
}

export default function ScanForm({ onScanStarted }: ScanFormProps) {
  const [targetUrl, setTargetUrl] = useState('');
  const [scanType, setScanType] = useState<'spider' | 'active' | 'full'>('full');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await startScan(targetUrl, scanType);
      onScanStarted(result.scanId);
      setTargetUrl('');
    } catch (err: any) {
      setError(err.message || 'Failed to start scan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">Start New Scan</h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="targetUrl" className="block text-sm font-medium text-gray-700 mb-2">
            Target URL
          </label>
          <input
            type="url"
            id="targetUrl"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="https://example.com"
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
          />
        </div>

        <div>
          <label htmlFor="scanType" className="block text-sm font-medium text-gray-700 mb-2">
            Scan Type
          </label>
          <select
            id="scanType"
            value={scanType}
            onChange={(e) => setScanType(e.target.value as 'spider' | 'active' | 'full')}
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
          >
            <option value="full">Full Scan (Spider + Active)</option>
            <option value="spider">Spider Only</option>
            <option value="active">Active Scan Only</option>
          </select>
          <p className="mt-1 text-sm text-gray-500">
            {scanType === 'full' && 'Comprehensive scan including crawling and vulnerability testing'}
            {scanType === 'spider' && 'Only crawl the site to discover URLs'}
            {scanType === 'active' && 'Actively test for vulnerabilities (requires prior spidering)'}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-2 px-4 rounded-md transition-colors"
        >
          {loading ? 'Starting Scan...' : 'Start Scan'}
        </button>
      </form>
    </div>
  );
}
