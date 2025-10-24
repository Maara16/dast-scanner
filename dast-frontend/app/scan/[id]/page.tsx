'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getScan, getScanReport, resumeScan, Scan, ScanReport, Alert } from '@/lib/api';
import Link from 'next/link';

export default function ScanDetailPage() {
  const params = useParams();
  const router = useRouter();
  const scanId = params.id as string;
  console.log("params:", params)
  console.log('Scan ID:', scanId);

  const [scan, setScan] = useState<Scan | null>(null);
  const [report, setReport] = useState<ScanReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRisk, setSelectedRisk] = useState<string>('all');
  const [isResuming, setIsResuming] = useState(false);

  const loadScanData = async () => {
    try {
      const scanData = await getScan(scanId);
      setScan(scanData);

      if (scanData.status === 'completed') {
        const reportData = await getScanReport(scanId);
        setReport(reportData);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load scan data');
    } finally {
      setLoading(false);
    }
  };

  const handleResumeScan = async () => {
    setIsResuming(true);
    try {
      await resumeScan(scanId);
      await loadScanData();
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Failed to resume scan');
    } finally {
      setIsResuming(false);
    }
  };

  useEffect(() => {
    loadScanData();

    // Refresh while scan is running
    const interval = setInterval(() => {
      if (scan?.status === 'running' || scan?.status === 'pending') {
        loadScanData();
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [scanId, scan?.status]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'running': return 'bg-blue-100 text-blue-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'High': return 'bg-red-100 text-red-800 border-red-200';
      case 'Medium': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'Low': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'Informational': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Get alerts array from report
  const alertsArray = report?.alerts?.alerts || [];

  const filteredAlerts = alertsArray.filter(
    (alert: Alert) => selectedRisk === 'all' || alert.risk === selectedRisk
  );

  // Get summary from scan or report
  const summary = report?.summary?.alertsSummary || null;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !scan) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
            {error || 'Scan not found'}
          </div>
          <Link href="/" className="text-blue-600 hover:text-blue-800 mt-4 inline-block">
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link href="/" className="text-blue-600 hover:text-blue-800 text-sm mb-2 inline-block">
            ← Back to Dashboard
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Scan Details</h1>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Scan Info Card */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <h3 className="text-sm font-medium text-gray-500">Target URL</h3>
              <p className="mt-1 text-sm text-gray-900 break-all">{scan.targetUrl}</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500">Scan Type</h3>
              <p className="mt-1 text-sm text-gray-900">{scan.scanType}</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500">Status</h3>
              <span className={`mt-1 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(scan.status)}`}>
                {scan.status}
              </span>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500">Progress</h3>
              <div className="mt-1 flex items-center">
                <div className="flex-1 bg-gray-200 rounded-full h-2 mr-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{ width: `${scan.progress}%` }}
                  ></div>
                </div>
                <span className="text-sm text-gray-900">{scan.progress}%</span>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
            <div>
              <h3 className="text-sm font-medium text-gray-500">Started At</h3>
              <p className="mt-1 text-sm text-gray-900">
                {new Date(scan.startedAt).toLocaleString()}
              </p>
            </div>
            {scan.completedAt && (
              <div>
                <h3 className="text-sm font-medium text-gray-500">Completed At</h3>
                <p className="mt-1 text-sm text-gray-900">
                  {new Date(scan.completedAt).toLocaleString()}
                </p>
              </div>
            )}
          </div>

          {scan.error && (
            <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
              <strong>Error:</strong> {scan.error}
            </div>
          )}

          {/* Checkpoint Info & Resume Button */}
          {scan.status === 'failed' && scan.checkpoint && (
            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-md p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-blue-900">Scan Can Be Resumed</h3>
                  <p className="text-sm text-blue-700 mt-1">
                    This scan failed during the <strong>{scan.checkpoint.phase}</strong> phase.
                    You can resume it from where it left off.
                  </p>
                  {scan.checkpoint.spiderScanId && (
                    <p className="text-xs text-blue-600 mt-2">
                      Spider Scan ID: {scan.checkpoint.spiderScanId}
                    </p>
                  )}
                  {scan.checkpoint.activeScanId && (
                    <p className="text-xs text-blue-600">
                      Active Scan ID: {scan.checkpoint.activeScanId}
                    </p>
                  )}
                </div>
                <button
                  onClick={handleResumeScan}
                  disabled={isResuming}
                  className={`ml-4 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition ${
                    isResuming ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  {isResuming ? 'Resuming...' : 'Resume Scan'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Summary Card */}
        {summary && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Vulnerability Summary</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="text-3xl font-bold text-red-600">
                  {summary.High || 0}
                </div>
                <div className="text-sm text-red-700 mt-1">High Risk</div>
              </div>
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <div className="text-3xl font-bold text-orange-600">
                  {summary.Medium || 0}
                </div>
                <div className="text-sm text-orange-700 mt-1">Medium Risk</div>
              </div>
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="text-3xl font-bold text-yellow-600">
                  {summary.Low || 0}
                </div>
                <div className="text-sm text-yellow-700 mt-1">Low Risk</div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="text-3xl font-bold text-blue-600">
                  {summary.Informational || 0}
                </div>
                <div className="text-sm text-blue-700 mt-1">Informational</div>
              </div>
            </div>
          </div>
        )}

        {/* Alerts/Findings */}
        {alertsArray.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">Findings ({filteredAlerts.length})</h2>
              <select
                value={selectedRisk}
                onChange={(e) => setSelectedRisk(e.target.value)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm text-black"
              >
                <option value="all">All Risks</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
                <option value="Informational">Informational</option>
              </select>
            </div>

            <div className="space-y-4">
              {filteredAlerts.map((alert: Alert, index: number) => (
                <div
                  key={index}
                  className={`border rounded-lg p-4 ${getRiskColor(alert.risk)}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{alert.alert}</h3>
                      <p className="text-sm mt-1 opacity-80">{alert.url}</p>
                    </div>
                    <div className="ml-4 flex flex-col items-end space-y-1">
                      <span className={`px-2 py-1 rounded text-xs font-semibold`}>
                        {alert.risk}
                      </span>
                      <span className="text-xs opacity-70">
                        Confidence: {alert.confidence}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2 text-sm">
                    <div>
                      <h4 className="font-semibold">Description:</h4>
                      <p className="mt-1 opacity-90">{alert.description}</p>
                    </div>
                    <div>
                      <h4 className="font-semibold">Solution:</h4>
                      <p className="mt-1 opacity-90">{alert.solution}</p>
                    </div>
                    {(alert.cweid || alert.wascid) && (
                      <div className="flex gap-4 text-xs opacity-70">
                        {alert.cweid && <span>CWE ID: {alert.cweid}</span>}
                        {alert.wascid && <span>WASC ID: {alert.wascid}</span>}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {scan.status === 'completed' && alertsArray.length === 0 && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
            <h3 className="text-lg font-semibold text-green-900">No Vulnerabilities Found</h3>
            <p className="text-sm text-green-700 mt-2">
              Great news! The scan completed without finding any security issues.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}