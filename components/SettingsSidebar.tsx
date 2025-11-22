import React from 'react';
import { Voice } from '../types';
import { SettingsIcon } from './icons';

interface SettingsSidebarProps {
  saveLogs: boolean;
  onSaveLogsChange: (val: boolean) => void;
  selectedVoice: string;
  onVoiceChange: (val: string) => void;
  voices: Voice[];
  tonePrompt: string;
  onTonePromptChange: (val: string) => void;
  speakingRate: number;
  onSpeakingRateChange: (val: number) => void;
  onError: (msg: string | null) => void;
}

const SettingsSidebar: React.FC<SettingsSidebarProps> = ({
  saveLogs,
  onSaveLogsChange,
  selectedVoice,
  onVoiceChange,
  voices,
  tonePrompt,
  onTonePromptChange,
  speakingRate,
  onSpeakingRateChange
}) => {
  return (
    <div className="bg-gray-800 rounded-lg p-6 shadow-lg sticky top-6">
      <div className="flex items-center gap-2 mb-6 pb-4 border-b border-gray-700">
        <SettingsIcon />
        <h2 className="text-xl font-semibold">Configuration</h2>
      </div>

      <div className="space-y-6">
        {/* Voice Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">
            TTS Voice Model
          </label>
          <div className="grid grid-cols-1 gap-2">
            {voices.map((voice) => (
              <label
                key={voice.id}
                className={`
                  flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all
                  ${
                    selectedVoice === voice.id
                      ? 'bg-purple-900/30 border-purple-500 text-white'
                      : 'bg-gray-700/30 border-gray-700 text-gray-400 hover:bg-gray-700'
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="voice"
                    value={voice.id}
                    checked={selectedVoice === voice.id}
                    onChange={(e) => onVoiceChange(e.target.value)}
                    className="hidden"
                  />
                  <div className={`w-3 h-3 rounded-full border ${selectedVoice === voice.id ? 'bg-purple-500 border-purple-500' : 'border-gray-500'}`}></div>
                  <span className="font-medium">{voice.name}</span>
                </div>
                <span className="text-xs bg-gray-900 px-2 py-1 rounded text-gray-500">
                  {voice.gender}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Speaking Rate */}
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2 flex justify-between">
            <span>Speaking Rate</span>
            <span className="text-white">{speakingRate}x</span>
          </label>
          <input
            type="range"
            min="0.5"
            max="2.0"
            step="0.1"
            value={speakingRate}
            onChange={(e) => onSpeakingRateChange(parseFloat(e.target.value))}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>0.5x</span>
            <span>1.0x</span>
            <span>2.0x</span>
          </div>
        </div>

        {/* Tone Prompt */}
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">
            Tone / Style
          </label>
          <textarea
            value={tonePrompt}
            onChange={(e) => onTonePromptChange(e.target.value)}
            className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-sm text-gray-200 focus:outline-none focus:border-purple-500 transition-colors resize-none"
            rows={3}
            placeholder="e.g., Excited and energetic..."
          />
        </div>

        {/* Toggle Logs */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-700">
          <span className="text-sm text-gray-400">Save detailed logs</span>
          <button
            onClick={() => onSaveLogsChange(!saveLogs)}
            className={`w-12 h-6 rounded-full p-1 transition-colors ${
              saveLogs ? 'bg-purple-600' : 'bg-gray-700'
            }`}
          >
            <div
              className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform ${
                saveLogs ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsSidebar;