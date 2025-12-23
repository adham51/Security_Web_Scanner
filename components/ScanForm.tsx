'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';

interface ScanFormProps {
  onScanStart: (scanId: string) => void;
}

export default function ScanForm({ onScanStart }: ScanFormProps) {
  const [url, setUrl] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!url) {
      setError('Please enter a URL');
      return;
    }

    try {
      setIsScanning(true);
      
      const response = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) {
        throw new Error('Failed to start scan');
      }

      const data = await response.json();
      onScanStart(data.scanId);

    } catch (err) {
      setError('Failed to start scan. Please try again.');
      setIsScanning(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-3xl mx-auto">
      <div className="bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">
          Web Vulnerability Scanner
        </h1>
        
        <div className="space-y-4">
          <div>
            <label htmlFor="url" className="block text-sm font-medium text-gray-700 mb-2">
              Target URL
            </label>
            <input
              type="url"
              id="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={isScanning}
              required
            />
          </div>

          {error && (
            <div className="text-red-600 text-sm">{error}</div>
          )}

          <button
            type="submit"
            disabled={isScanning}
            className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
          >
            {isScanning ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                Scanning...
              </>
            ) : (
              'Start Vulnerability Scan'
            )}
          </button>
        </div>

        <p className="text-sm text-gray-500 mt-4">
          ⚠️ Only scan websites you own or have permission to test
        </p>
      </div>
    </form>
  );
}

