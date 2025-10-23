'use client';

import { useState } from 'react';
import ScanForm from '@/components/ScanForm';
import ScanList from '@/components/ScanList';
import ZapStatus from '@/components/ZapStatus';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [refreshKey, setRefreshKey] = useState(0);

  const handleScanStarted = (scanId: string) => {
    // Refresh the scan list
    setRefreshKey((prev) => prev + 1);
    // Navigate to the scan detail page
    router.push(`/scan/${scanId}`);
  };

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">DAST Scanner</h1>
              <p className="text-sm text-gray-500 mt-1">
                Dynamic Application Security Testing powered by OWASP ZAP
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <ZapStatus />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Scan Form - Left Column */}
          <div className="lg:col-span-1">
            <ScanForm onScanStarted={handleScanStarted} />
          </div>

          {/* Scan List - Right Column */}
          <div className="lg:col-span-2">
            <ScanList key={refreshKey} />
          </div>
        </div>

        {/* Info Cards */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-semibold text-blue-900 mb-2">Spider Scan</h3>
            <p className="text-sm text-blue-700">
              Crawls your application to discover all accessible pages and endpoints. Fast and non-intrusive.
            </p>
          </div>
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <h3 className="font-semibold text-orange-900 mb-2">Active Scan</h3>
            <p className="text-sm text-orange-700">
              Actively tests discovered endpoints for security vulnerabilities. More thorough but takes longer.
            </p>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
            <h3 className="font-semibold text-purple-900 mb-2">Full Scan</h3>
            <p className="text-sm text-purple-700">
              Combines both spider and active scanning for comprehensive security testing. Recommended for best results.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
