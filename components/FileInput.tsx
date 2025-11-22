import React, { useRef } from 'react';
import { UploadIcon, CheckCircleIcon, MusicIcon } from './icons';

interface FileInputProps {
  file: File | null;
  onFileChange: (file: File | null) => void;
}

const FileInput: React.FC<FileInputProps> = ({ file, onFileChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileChange(e.target.files[0]);
    }
  };

  return (
    <div
      className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 ${
        file
          ? 'border-green-500 bg-green-500/10'
          : 'border-gray-600 hover:border-purple-500 hover:bg-gray-700/50'
      }`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      <input
        type="file"
        ref={inputRef}
        onChange={handleChange}
        accept="audio/*,video/*"
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
      
      <div className="flex flex-col items-center justify-center pointer-events-none">
        {file ? (
          <>
            <div className="w-16 h-16 rounded-full bg-green-500 flex items-center justify-center mb-4 shadow-lg shadow-green-500/20">
              <MusicIcon />
            </div>
            <h3 className="text-lg font-semibold text-white mb-1">{file.name}</h3>
            <p className="text-sm text-green-400 flex items-center gap-1">
              <CheckCircleIcon />
              Ready for processing
            </p>
          </>
        ) : (
          <>
            <div className="w-16 h-16 rounded-full bg-gray-700 flex items-center justify-center mb-4">
              <UploadIcon />
            </div>
            <h3 className="text-lg font-semibold text-white mb-1">
              Drop audio/video file here
            </h3>
            <p className="text-sm text-gray-400">or click to browse</p>
            <p className="text-xs text-gray-500 mt-4">
              Supports MP3, WAV, MP4, WEBM
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default FileInput;