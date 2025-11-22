export type AppState = 'idle' | 'ready' | 'processing' | 'completed' | 'error';

export interface Log {
  timestamp: Date;
  message: string;
  type: 'info' | 'error' | 'success';
}

export interface ProcessingResult {
  language: string;
  text: string;
  audioUrl: string;
}

export interface Voice {
  id: string;
  name: string;
  gender: 'Male' | 'Female';
}

export interface Language {
  code: string;
  name: string;
}