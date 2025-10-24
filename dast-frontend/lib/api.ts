// API Client for DAST Scanner Backend

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:1337';

export interface ScanCheckpoint {
  phase: 'spider' | 'active';
  spiderScanId?: string;
  activeScanId?: string;
}

export interface Scan {
  id: string;
  targetUrl: string;
  scanType: 'spider' | 'active' | 'full';
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress: number;
  alerts?: Alert[];
  summary?: AlertSummary;
  error?: string;
  checkpoint?: ScanCheckpoint;
  startedAt: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Alert {
  sourceid: string;
  alert: string;
  risk: 'High' | 'Medium' | 'Low' | 'Informational';
  confidence: string;
  description: string;
  url: string;
  solution: string;
  cweid?: string;
  wascid?: string;
}

export interface AlertSummary {
  High?: number;
  Medium?: number;
  Low?: number;
  Informational?: number;
}

export interface ZapStatus {
  status: 'running' | 'stopped';
  host: string;
  port: number;
  zapPath?: string;
  autoStart: boolean;
}

export interface ScanReport {
  scanId: string;
  targetUrl: string;
  scanType: string;
  status: string;
  alerts: {
    alerts: Alert[];
  };
  summary: {
    alertsSummary: AlertSummary;
  };
  startedAt: number;
  completedAt: number;
}

// ZAP Management API
export async function getZapStatus(): Promise<ZapStatus> {
  const response = await fetch(`${API_URL}/api/zap/status`);
  if (!response.ok) throw new Error('Failed to get ZAP status');
  return response.json();
}

export async function startZap(): Promise<any> {
  const response = await fetch(`${API_URL}/api/zap/start`, { method: 'POST' });
  if (!response.ok) throw new Error('Failed to start ZAP');
  return response.json();
}

export async function stopZap(): Promise<any> {
  const response = await fetch(`${API_URL}/api/zap/stop`, { method: 'POST' });
  if (!response.ok) throw new Error('Failed to stop ZAP');
  return response.json();
}

export async function getZapVersion(): Promise<{ version: string }> {
  const response = await fetch(`${API_URL}/api/zap/version`);
  if (!response.ok) throw new Error('Failed to get ZAP version');
  return response.json();
}

// Scan API
export async function startScan(targetUrl: string, scanType: 'spider' | 'active' | 'full' = 'full'): Promise<{ scanId: string; message: string }> {
  const response = await fetch(`${API_URL}/api/scan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetUrl, scanType }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to start scan');
  }
  return response.json();
}

export async function getScan(scanId: string): Promise<Scan> {
  const response = await fetch(`${API_URL}/api/scan/${scanId}`);
  if (!response.ok) throw new Error('Failed to get scan');
  return response.json();
}

export async function listScans(): Promise<Scan[]> {
  const response = await fetch(`${API_URL}/api/scans`);
  if (!response.ok) throw new Error('Failed to list scans');
  return response.json();
}

export async function getScanReport(scanId: string): Promise<ScanReport> {
  const response = await fetch(`${API_URL}/api/scan/${scanId}/report`);
  if (!response.ok) throw new Error('Failed to get scan report');
  return response.json();
}

export async function resumeScan(scanId: string): Promise<{ message: string; scanId: string; checkpoint: ScanCheckpoint }> {
  const response = await fetch(`${API_URL}/api/scan/${scanId}/resume`, {
    method: 'POST',
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to resume scan');
  }
  return response.json();
}
