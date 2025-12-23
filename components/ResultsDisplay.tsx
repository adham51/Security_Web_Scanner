'use client';

import { useEffect, useState } from 'react';
import { FileJson, FileText, Shield } from 'lucide-react';
import { ScanResult } from '@/lib/types';
import VulnerabilityCard from './VulnerabilityCard';

interface ResultsDisplayProps {
  scanId: string;
}

export default function ResultsDisplay({ scanId }: ResultsDisplayProps) {
  const [results, setResults] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResults();
    
    // Poll for results if not found initially
    const interval = setInterval(() => {
      if (!results && loading) {
        fetchResults();
      } else {
        clearInterval(interval);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [scanId]);

  const fetchResults = async () => {
    try {
      const response = await fetch(`/api/scan-status/${scanId}`);
      if (response.ok) {
        const data = await response.json();
        setResults(data);
        setLoading(false);
      }
    } catch (error) {
      console.error('Failed to fetch results:', error);
      setLoading(false);
    }
  };

  const downloadPDF = () => {
    window.open(`/api/export/pdf?scanId=${scanId}`, '_blank');
  };

  const downloadJSON = () => {
    window.open(`/api/export/json?scanId=${scanId}`, '_blank');
  };

  if (loading) {
    return <div className="text-center py-12">Loading results...</div>;
  }

  if (!results) {
    return <div className="text-center py-12">No results found</div>;
  }

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Scan Results</h1>
            <p className="text-gray-600">{results.targetUrl}</p>
            <p className="text-sm text-gray-500 mt-1">
              Scanned on {new Date(results.startTime).toLocaleString()} • 
              Duration: {(results.duration / 1000).toFixed(1)}s
            </p>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={downloadJSON}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <FileJson size={18} />
              JSON
            </button>
            <button
              onClick={downloadPDF}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <FileText size={18} />
              PDF
            </button>
          </div>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="text-red-600 text-3xl font-bold">{results.summary.criticalCount}</div>
            <div className="text-red-800 text-sm font-medium">Critical</div>
          </div>
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="text-orange-600 text-3xl font-bold">{results.summary.highCount}</div>
            <div className="text-orange-800 text-sm font-medium">High</div>
          </div>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="text-yellow-600 text-3xl font-bold">{results.summary.mediumCount}</div>
            <div className="text-yellow-800 text-sm font-medium">Medium</div>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="text-blue-600 text-3xl font-bold">{results.summary.lowCount}</div>
            <div className="text-blue-800 text-sm font-medium">Low</div>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <div className="text-gray-900 text-3xl font-bold">{results.summary.riskScore}</div>
            <div className="text-gray-600 text-sm font-medium">Risk Score</div>
          </div>
        </div>

        {/* Metadata */}
        <div className="mt-6 grid grid-cols-3 gap-4 text-sm">
          <div>
            <span className="text-gray-600">Forms Found:</span>{' '}
            <span className="font-semibold">{results.metadata.formsFound}</span>
          </div>
          <div>
            <span className="text-gray-600">Inputs Found:</span>{' '}
            <span className="font-semibold">{results.metadata.inputsFound}</span>
          </div>
          <div>
            <span className="text-gray-600">Tests Performed:</span>{' '}
            <span className="font-semibold">{results.metadata.testsPerformed}</span>
          </div>
        </div>
      </div>

      {/* Vulnerabilities */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          Vulnerabilities ({results.vulnerabilities.length})
        </h2>
        
        {results.vulnerabilities.length === 0 ? (
          <div className="bg-green-50 border border-green-200 rounded-lg p-8 text-center">
            <Shield className="mx-auto text-green-600 mb-3" size={48} />
            <h3 className="text-xl font-semibold text-green-900 mb-2">
              No Vulnerabilities Found!
            </h3>
            <p className="text-green-700">
              The scan didn't detect any security issues. However, this doesn't guarantee the application is completely secure.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {results.vulnerabilities.map((vuln) => (
              <VulnerabilityCard key={vuln.id} vulnerability={vuln} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

