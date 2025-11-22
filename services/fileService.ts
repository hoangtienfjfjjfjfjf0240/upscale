import { Log, ProcessingResult } from '../types';

export const extractOrNormalizeAudio = async (file: File): Promise<Blob> => {
  // In a real browser environment, we can just return the file as a Blob
  // because standard AudioContext/Gemini API can handle most web-compatible audio/video containers.
  // If extensive ffmpeg-like conversion is needed, we'd use a WASM library,
  // but for this demo we assume the input is reasonably compatible (mp3, wav, mp4, webm).
  return file; 
};

export const getMediaDuration = (file: File): Promise<number> => {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      window.URL.revokeObjectURL(video.src);
      resolve(video.duration);
    };
    video.onerror = () => {
       resolve(0); 
    }
    video.src = URL.createObjectURL(file);
  });
};

export const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        // Remove the data URL prefix (e.g., "data:audio/wav;base64,")
        const base64 = reader.result.split(',')[1];
        resolve(base64);
      } else {
        reject(new Error('Failed to convert blob to base64'));
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export const generateDownloadables = async (
  data: any, 
  logs: Log[] | null, 
  results: ProcessingResult[]
) => {
  // Since we can't use a full zip library easily in a single-file response structure without CDNs or large imports,
  // we will create individual download links dynamically in the UI or 
  // package the transcript JSON.
  
  // For this implementation, we'll create a JSON blob of the transcript 
  // and make the audio files available via the ResultsTable logic.
  // This function can just prepare the JSON blob.
  
  const packageData = {
    ...data,
    generated_at: new Date().toISOString(),
    logs: logs ? logs.map(l => `[${l.timestamp.toISOString()}] ${l.type.toUpperCase()}: ${l.message}`) : undefined,
  };
  
  const jsonBlob = new Blob([JSON.stringify(packageData, null, 2)], { type: 'application/json' });
  const jsonUrl = URL.createObjectURL(jsonBlob);
  
  // Inject a download link into the DOM (hacky but fits the prompt's App.tsx structure)
  const container = document.getElementById('download-links');
  if (container) {
    container.innerHTML = ''; // Clear previous
    
    const jsonLink = document.createElement('a');
    jsonLink.href = jsonUrl;
    jsonLink.download = 'localization_transcript.json';
    jsonLink.className = "flex items-center gap-2 px-4 py-2 bg-gray-700 rounded hover:bg-gray-600 transition-colors text-sm font-medium text-white";
    jsonLink.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
      Download Transcript (JSON)
    `;
    container.appendChild(jsonLink);
  }
};