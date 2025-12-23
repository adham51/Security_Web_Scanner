'use client';

import { useState } from 'react';
import ScanForm from '@/components/ScanForm';
import ProgressIndicator from '@/components/ProgressIndicator';
import ResultsDisplay from '@/components/ResultsDisplay';

type ViewState = 'form' | 'scanning' | 'results';

export default function Home() {
  const [view, setView] = useState<ViewState>('form');
  const [scanId, setScanId] = useState<string>('');

  const handleScanStart = (id: string) => {
    setScanId(id);
    setView('scanning');
  };

  const handleScanComplete = () => {
    setView('results');
  };

  const handleNewScan = () => {
    setView('form');
    setScanId('');
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="container mx-auto">
        {view === 'form' && <ScanForm onScanStart={handleScanStart} />}
        
        {view === 'scanning' && (
          <ProgressIndicator scanId={scanId} onComplete={handleScanComplete} />
        )}
        
        {view === 'results' && (
          <>
            <ResultsDisplay scanId={scanId} />
            <div className="text-center mt-8">
              <button
                onClick={handleNewScan}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Scan Another Website
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

