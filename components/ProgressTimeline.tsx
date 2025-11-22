import React from 'react';
import { AppState } from '../types';

interface ProgressTimelineProps {
  stages: string[];
  currentStage: number;
  status: AppState;
}

const ProgressTimeline: React.FC<ProgressTimelineProps> = ({ stages, currentStage, status }) => {
  return (
    <div className="w-full overflow-x-auto pb-4">
      <div className="flex items-center justify-between min-w-[600px]">
        {stages.map((stage, index) => {
          const isCompleted = index < currentStage;
          const isCurrent = index === currentStage;
          const isPending = index > currentStage;

          return (
            <div key={index} className="flex flex-col items-center relative flex-1">
              {/* Line Connector */}
              {index !== 0 && (
                <div
                  className={`absolute top-4 right-[50%] w-full h-1 -z-10 ${
                    index <= currentStage ? 'bg-purple-500' : 'bg-gray-700'
                  }`}
                />
              )}

              <div
                className={`
                  w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all duration-500
                  ${
                    isCompleted
                      ? 'bg-purple-500 border-purple-500 text-white scale-100'
                      : isCurrent
                      ? 'bg-gray-900 border-purple-500 text-purple-500 scale-110 shadow-[0_0_15px_rgba(168,85,247,0.5)]'
                      : 'bg-gray-800 border-gray-700 text-gray-500'
                  }
                `}
              >
                {isCompleted ? '✓' : index + 1}
              </div>
              <span
                className={`
                  mt-3 text-xs font-medium transition-colors duration-300
                  ${
                    isCurrent || isCompleted
                      ? 'text-white'
                      : 'text-gray-500'
                  }
                `}
              >
                {stage}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ProgressTimeline;