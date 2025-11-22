import React, { useState, useCallback, useRef } from 'react';
import { AppState, Log, ProcessingResult } from './types';
import { AVAILABLE_LANGUAGES, PROCESS_STAGES, GEMINI_TTS_VOICES } from './constants';
import { transcribeAudio, translateText } from './services/geminiService';
import { generateTTS } from './services/ttsService';
import { extractOrNormalizeAudio, generateDownloadables, getMediaDuration } from './services/fileService';
import FileInput from './components/FileInput';
import LanguageSelector from './components/LanguageSelector';
import SettingsSidebar from './components/SettingsSidebar';
import ProgressTimeline from './components/ProgressTimeline';
import LogConsole from './components/LogConsole';
import ResultsTable from './components/ResultsTable';
import { SparklesIcon, ExclamationCircleIcon } from './components/icons';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>('idle');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(['vi', 'fr']);
  const [logs, setLogs] = useState<Log[]>([]);
  const [currentStage, setCurrentStage] = useState<number>(0);
  const [results, setResults] = useState<ProcessingResult[]>([]);
  const [saveLogs, setSaveLogs] = useState<boolean>(true);
  const [selectedTtsVoice, setSelectedTtsVoice] = useState<string>(GEMINI_TTS_VOICES[0].id);
  const [tonePrompt, setTonePrompt] = useState<string>("Say it with a cheerful and engaging tone");
  const [speakingRate, setSpeakingRate] = useState<number>(1.0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const logsRef = useRef<Log[]>([]);

  const addLog = useCallback((message: string, type: 'info' | 'error' | 'success' = 'info') => {
    const newLog = { timestamp: new Date(), message, type };
    logsRef.current = [...logsRef.current, newLog];
    setLogs(logsRef.current);
  }, []);

  const handleFileChange = (file: File | null) => {
    setErrorMessage(null); // Clear previous errors
    if (file) {
      setSelectedFile(file);
      setAppState('ready');
      setResults([]);
      setLogs([]);
      logsRef.current = [];
      setCurrentStage(0);
      addLog(`📄 File selected: ${file.name}`);
    } else {
      setSelectedFile(null);
      setAppState('idle');
    }
  };

  const handleStartProcess = useCallback(async () => {
    if (!selectedFile) return;

    setAppState('processing');
    setResults([]);
    setLogs([]);
    logsRef.current = [];
    setErrorMessage(null);

    try {
      // 1. Audio Extraction/Normalization
      setCurrentStage(1);
      addLog('① Extracting audio and checking duration...');
      const [audioBlob, duration] = await Promise.all([
        extractOrNormalizeAudio(selectedFile),
        getMediaDuration(selectedFile)
      ]);
      addLog(`✅ Audio extracted. Duration: ${duration.toFixed(2)}s`, 'success');
      
      // 2. Speech-to-Text
      setCurrentStage(2);
      addLog('② Transcribing speech to text with Gemini (Flash)...');
      const { original_language, transcript } = await transcribeAudio(audioBlob);
      addLog(`✅ Transcription complete. Detected language: ${original_language.toUpperCase()}`, 'success');

      // 3. Translation with Timing Constraints
      setCurrentStage(3);
      addLog(`③ Translating text to: ${selectedLanguages.join(', ').toUpperCase()} using Gemini 3 Pro...`);
      addLog(`   - Constraint: Must fit within ${duration.toFixed(2)}s`);
      const translations = await translateText(transcript, selectedLanguages, duration);
      addLog('✅ Smart Dubbing translations completed.', 'success');

      // 4. Generate TTS
      setCurrentStage(4);
      addLog(`④ Generating multilingual voices with Gemini TTS (Voice: ${selectedTtsVoice}, Speed: ${speakingRate}x)...`);
      const generatedAudios: ProcessingResult[] = [];
      for (const lang of selectedLanguages) {
        addLog(`   - Generating voice for ${lang.toUpperCase()}...`);
        const textToSpeak = translations[lang];
        if (textToSpeak) {
          const audioUrl = await generateTTS(textToSpeak, selectedTtsVoice, tonePrompt, speakingRate);
          generatedAudios.push({ language: lang, text: textToSpeak, audioUrl });
        }
      }
      setResults(generatedAudios);
      addLog('✅ Multilingual voices generated.', 'success');

      // 5. Save Result
      setCurrentStage(5);
      addLog('⑤ Preparing results for download...');
      const transcriptData = { original_language, transcript, translations, local_audio_paths: generatedAudios.reduce((acc, r) => ({...acc, [r.language]: `${r.language}_voice.wav`}), {}) };
      await generateDownloadables(transcriptData, saveLogs ? logsRef.current : null, generatedAudios);
      addLog('✅ All steps completed successfully! Results are ready for download.', 'success');
      setAppState('completed');

    } catch (error) {
      console.error(error);
      const errMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
      addLog(`❌ Error: ${errMessage}`, 'error');
      setErrorMessage(`Error: ${errMessage}. Please ensure your API key is valid.`);
      setAppState('error');
      setCurrentStage(prev => Math.max(prev, 1)); // Ensure progress bar shows something
    }
  }, [selectedFile, selectedLanguages, addLog, saveLogs, selectedTtsVoice, tonePrompt, speakingRate]);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans">
      {errorMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 bg-red-800 border border-red-600 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-4 z-50 animate-fade-in-down">
          <ExclamationCircleIcon />
          <span>{errorMessage}</span>
          <button onClick={() => setErrorMessage(null)} className="text-red-200 hover:text-white font-bold text-xl">&times;</button>
        </div>
      )}
      <style>{`
        @keyframes fade-in-down {
          0% { opacity: 0; transform: translate(-50%, -20px); }
          100% { opacity: 1; transform: translate(-50%, 0); }
        }
        .animate-fade-in-down { animation: fade-in-down 0.3s ease-out forwards; }
        @keyframes fade-in {
          from { opacity: 0; } to { opacity: 1; }
        }
        .animate-fade-in { animation: fade-in 0.2s ease-out; }
      `}</style>

      <div className="container mx-auto p-4 md:p-8">
        <header className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
            🎧 Voice Localizer
          </h1>
          <p className="text-gray-400 mt-2">Powered by Gemini 3 Pro & Gemini 2.5 Flash TTS</p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-gray-800 rounded-lg p-6 shadow-lg border border-gray-700">
              <h2 className="text-xl font-semibold mb-4 border-b border-gray-700 pb-2 flex items-center gap-2">
                 <span className="bg-purple-500 w-6 h-6 rounded-full flex items-center justify-center text-xs text-white">1</span>
                 Upload Media
              </h2>
              <FileInput onFileChange={handleFileChange} file={selectedFile} />
            </div>

            <div className="bg-gray-800 rounded-lg p-6 shadow-lg border border-gray-700">
              <h2 className="text-xl font-semibold mb-4 border-b border-gray-700 pb-2 flex items-center gap-2">
                <span className="bg-purple-500 w-6 h-6 rounded-full flex items-center justify-center text-xs text-white">2</span>
                Select Target Languages
              </h2>
              <LanguageSelector
                languages={AVAILABLE_LANGUAGES}
                selectedLanguages={selectedLanguages}
                onChange={setSelectedLanguages}
              />
            </div>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-4">
               <button
                  onClick={handleStartProcess}
                  disabled={appState === 'processing' || !selectedFile || selectedLanguages.length === 0}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold rounded-lg shadow-lg hover:from-purple-600 hover:to-pink-600 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 disabled:scale-100"
                >
                  <SparklesIcon />
                  {appState === 'processing' ? 'Processing...' : 'Start Localization'}
                </button>
            </div>
          </div>

          <div className="lg:col-span-1 space-y-8">
             <SettingsSidebar 
                saveLogs={saveLogs} 
                onSaveLogsChange={setSaveLogs}
                selectedVoice={selectedTtsVoice}
                onVoiceChange={setSelectedTtsVoice}
                voices={GEMINI_TTS_VOICES}
                tonePrompt={tonePrompt}
                onTonePromptChange={setTonePrompt}
                speakingRate={speakingRate}
                onSpeakingRateChange={setSpeakingRate}
                onError={setErrorMessage}
              />
          </div>
        </main>
        
        {(appState === 'processing' || appState === 'completed' || appState === 'error') && (
          <div className="mt-8 bg-gray-800 rounded-lg p-6 shadow-lg border border-gray-700">
              <h2 className="text-xl font-semibold mb-4 border-b border-gray-700 pb-2">Processing Pipeline</h2>
              <ProgressTimeline stages={PROCESS_STAGES} currentStage={currentStage} status={appState} />
              <div className="mt-6">
                <LogConsole logs={logs} />
              </div>
          </div>
        )}

        {appState === 'completed' && results.length > 0 && (
          <div className="mt-8 bg-gray-800 rounded-lg p-6 shadow-lg border border-gray-700">
             <h2 className="text-xl font-semibold mb-4 border-b border-gray-700 pb-2">Results</h2>
             <p className="text-gray-400 mb-4">Your localized audio files are ready. Use the player below to preview the <strong>Synced Dubbing</strong>.</p>
              <div id="download-links" className="flex items-center gap-4 mb-6 flex-wrap">
                {/* Download links injected here */}
              </div>
             <ResultsTable results={results} sourceFile={selectedFile} />
          </div>
        )}
      </div>
    </div>
  );
};

export default App;