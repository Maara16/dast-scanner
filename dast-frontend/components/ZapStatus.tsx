'use client';

import { useEffect, useState } from 'react';
import { getZapStatus, ZapStatus as ZapStatusType } from '@/lib/api';

export default function ZapStatus() {
  const [status, setStatus] = useState<ZapStatusType | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStatus = async () => {
    try {
      const data = await getZapStatus();
      setStatus(data);
    } catch (err) {
      console.error('Failed to load ZAP status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
    const interval = setInterval(loadStatus, 10000); // Refresh every 10 seconds
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-4">
        <div className="animate-pulse flex items-center space-x-4">
          <div className="h-3 w-3 bg-gray-300 rounded-full"></div>
          <div className="h-4 bg-gray-300 rounded w-32"></div>
        </div>
      </div>
    );
  }

  const isRunning = status?.status === 'running';

  return (
    <div className="bg-white rounded-lg shadow-md p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className={`h-3 w-3 rounded-full ${isRunning ? 'bg-green-500' : 'bg-red-500'}`}></div>
          <div>
            <h3 className="text-sm font-semibold text-gray-800">
              ZAP Status: {isRunning ? 'Running' : 'Stopped'}
            </h3>
            {status && (
              <p className="text-xs text-gray-500">
                {status.host}:{status.port}
              </p>
            )}
          </div>
        </div>
        {!isRunning && (
          <span className="text-xs text-red-600 font-medium">
            Scanner Offline
          </span>
        )}
      </div>
    </div>
  );
}
