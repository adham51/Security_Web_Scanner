'use client';

import { useEffect, useState } from 'react';
import { Loader2, Check } from 'lucide-react';

interface ProgressIndicatorProps {
  scanId: string;
  onComplete: () => void;
}

export default function ProgressIndicator({ scanId, onComplete }: ProgressIndicatorProps) {
  const [progress, setProgress] = useState({ stage: '', message: '', progress: 0 });

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const response = await fetch(`/api/scan?scanId=${scanId}`);
        const data = await response.json();
        
        setProgress(data);

        if (data.stage === 'complete') {
          clearInterval(interval);
          setTimeout(onComplete, 1000);
        }

        if (data.stage === 'error') {
          clearInterval(interval);
        }
      } catch (error) {
        console.error('Failed to fetch progress:', error);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [scanId, onComplete]);

  const stages = [
    { key: 'scraping', label: 'Scraping Website', progress: 25 },
    { key: 'ai-analysis', label: 'AI Analysis', progress: 50 },
    { key: 'active-testing', label: 'Active Testing', progress: 75 },
    { key: 'complete', label: 'Complete', progress: 100 },
  ];

  return (
    <div className="w-full max-w-3xl mx-auto bg-white rounded-lg shadow-lg p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Scanning in Progress...</h2>
      
      <div className="space-y-4">
        {stages.map((stage) => {
          const isActive = progress.stage === stage.key;
          const isComplete = progress.progress >= stage.progress;
          
          return (
            <div key={stage.key} className="flex items-center gap-4">
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                isComplete ? 'bg-green-500' : isActive ? 'bg-blue-500' : 'bg-gray-300'
              }`}>
                {isComplete ? (
                  <Check className="text-white" size={20} />
                ) : isActive ? (
                  <Loader2 className="text-white animate-spin" size={20} />
                ) : (
                  <div className="w-3 h-3 bg-white rounded-full" />
                )}
              </div>
              
              <div className="flex-1">
                <div className="font-medium text-gray-900">{stage.label}</div>
                {isActive && (
                  <div className="text-sm text-gray-600">{progress.message}</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6">
        <div className="bg-gray-200 rounded-full h-3 overflow-hidden">
          <div
            className="bg-blue-600 h-full transition-all duration-300"
            style={{ width: `${progress.progress}%` }}
          />
        </div>
        <div className="text-center text-sm text-gray-600 mt-2">
          {progress.progress}% Complete
        </div>
      </div>
    </div>
  );
}

