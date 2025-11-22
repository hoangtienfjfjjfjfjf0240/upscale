import React, { useEffect, useRef, useState } from 'react';
import { ProcessingResult } from '../types';
import { PlayIcon, PauseIcon, DownloadIcon } from './icons';
import { AVAILABLE_LANGUAGES } from '../constants';

interface ResultsTableProps {
  results: ProcessingResult[];
  sourceFile: File | null;
}

const ResultsTable: React.FC<ResultsTableProps> = ({ results, sourceFile }) => {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [activeAudioUrl, setActiveAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeLang, setActiveLang] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'theater'>('list');
  
  // Rendering State
  const [isRendering, setIsRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (sourceFile) {
      const url = URL.createObjectURL(sourceFile);
      setVideoUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [sourceFile]);

  // Sync Logic: Simulates "Merging" the audio into the video
  useEffect(() => {
    const video = videoRef.current;
    const audio = audioRef.current;

    if (!video || !audio) return;

    // If rendering, do not interfere with playback controls manually
    if (isRendering) return;

    const handlePlay = () => {
      video.play().catch(() => {}); 
      setIsPlaying(true);
    };
    
    const handlePause = () => {
      video.pause();
      setIsPlaying(false);
    };
    
    const handleSeek = () => {
      // Strict sync: if drift > 0.1s, snap video to audio
      if (Math.abs(video.currentTime - audio.currentTime) > 0.1) {
        video.currentTime = audio.currentTime;
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      video.pause();
      video.currentTime = 0;
    };

    // Audio drives the Video (Master-Slave relationship)
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('seeking', handleSeek);
    audio.addEventListener('timeupdate', handleSeek); 
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('seeking', handleSeek);
      audio.removeEventListener('timeupdate', handleSeek);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [activeAudioUrl, isRendering]);

  const handlePreview = (result: ProcessingResult) => {
    if (isRendering) return; // Disable preview while rendering

    if (activeAudioUrl === result.audioUrl) {
      if (isPlaying) {
        audioRef.current?.pause();
      } else {
        audioRef.current?.play();
      }
    } else {
      setActiveAudioUrl(result.audioUrl);
      setActiveLang(result.language);
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.muted = true; 
      }
      setTimeout(() => audioRef.current?.play(), 100);
    }
  };

  // --- Video Rendering Logic ---
  const downloadMergedVideo = async (result: ProcessingResult) => {
    if (!videoRef.current || !sourceFile) return;
    
    setIsRendering(true);
    setRenderProgress(0);
    
    const originalSrc = videoRef.current.src;
    const originalCurrentTime = videoRef.current.currentTime;
    const originalMuted = videoRef.current.muted;

    try {
      // 1. Setup invisible elements for recording
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      const tempVideo = document.createElement('video');
      tempVideo.src = URL.createObjectURL(sourceFile);
      tempVideo.muted = true; // Mute video track, we want the TTS audio
      tempVideo.crossOrigin = "anonymous";
      
      const tempAudio = new Audio(result.audioUrl);
      tempAudio.crossOrigin = "anonymous";

      await Promise.all([
        new Promise((resolve) => { tempVideo.onloadeddata = resolve; }),
        new Promise((resolve) => { tempAudio.onloadeddata = resolve; })
      ]);

      canvas.width = tempVideo.videoWidth;
      canvas.height = tempVideo.videoHeight;

      // 2. Setup MediaRecorder
      const stream = canvas.captureStream(30); // 30 FPS
      
      // Add audio track to stream
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const dest = audioCtx.createMediaStreamDestination();
      const source = audioCtx.createMediaElementSource(tempAudio);
      source.connect(dest);
      
      const combinedStream = new MediaStream([
        ...stream.getVideoTracks(),
        ...dest.stream.getAudioTracks()
      ]);

      const mediaRecorder = new MediaRecorder(combinedStream, {
        mimeType: 'video/webm;codecs=vp9,opus' // Standard web recording format
      });

      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${result.language}_dubbed_video.webm`;
        a.click();
        
        // Cleanup
        URL.revokeObjectURL(url);
        setIsRendering(false);
        setRenderProgress(0);
        audioCtx.close();
      };

      mediaRecorder.start();

      // 3. Playback and Draw Loop
      tempVideo.play();
      tempAudio.play();

      const duration = tempVideo.duration || 10; // Fallback if duration unknown

      const drawFrame = () => {
        if (!ctx) return;
        ctx.drawImage(tempVideo, 0, 0, canvas.width, canvas.height);
        
        const progress = (tempVideo.currentTime / duration) * 100;
        setRenderProgress(Math.min(progress, 100));

        // Stop when video ends
        if (tempVideo.ended || tempVideo.currentTime >= duration) {
          mediaRecorder.stop();
          tempVideo.pause();
          tempAudio.pause();
        } else {
          requestAnimationFrame(drawFrame);
        }
      };

      drawFrame();

    } catch (err) {
      console.error("Rendering failed", err);
      alert("Could not generate video. Browser may restrict capture.");
      setIsRendering(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Overlay for Rendering */}
      {isRendering && (
        <div className="fixed inset-0 bg-black/90 z-50 flex flex-col items-center justify-center text-white">
          <div className="w-64 bg-gray-700 h-2 rounded-full overflow-hidden mb-4">
            <div 
              className="h-full bg-purple-500 transition-all duration-100" 
              style={{ width: `${renderProgress}%` }}
            />
          </div>
          <h3 className="text-xl font-bold animate-pulse">Rendering Video...</h3>
          <p className="text-gray-400 text-sm mt-2">Please do not close this tab.</p>
        </div>
      )}

      {/* View Toggle */}
      <div className="flex justify-end">
        <div className="bg-gray-800 p-1 rounded-lg inline-flex">
           <button 
             onClick={() => setViewMode('list')}
             className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${viewMode === 'list' ? 'bg-gray-600 text-white' : 'text-gray-400 hover:text-white'}`}
           >
             List View
           </button>
           <button 
             onClick={() => setViewMode('theater')}
             className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${viewMode === 'theater' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'}`}
           >
             Theater Mode
           </button>
        </div>
      </div>

      <div className={`grid gap-8 ${viewMode === 'theater' ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-3'}`}>
        {/* Video Preview Section */}
        <div className={`${viewMode === 'theater' ? 'w-full max-w-4xl mx-auto' : 'lg:col-span-1'} flex flex-col gap-4`}>
          <div className="bg-black rounded-xl overflow-hidden shadow-2xl border border-gray-700 relative aspect-video group">
            {videoUrl ? (
              <video
                ref={videoRef}
                src={videoUrl}
                className="w-full h-full object-contain"
                muted 
                playsInline
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-600">
                No Video Source
              </div>
            )}
            
            {/* Status Overlay */}
            <div className="absolute top-4 left-4 flex flex-col gap-2">
               <div className="bg-black/80 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-md flex items-center gap-2 border border-white/10">
                  <span className={`w-2 h-2 rounded-full ${activeLang ? 'bg-green-500' : 'bg-gray-500'} ${isPlaying ? 'animate-pulse' : ''}`}/>
                  {activeLang ? (
                    <span className="font-medium">PREVIEW: {AVAILABLE_LANGUAGES.find(l => l.code === activeLang)?.name.toUpperCase()}</span>
                  ) : (
                    <span>ORIGINAL VIDEO (MUTED)</span>
                  )}
               </div>
            </div>

            {/* Floating Controls in Theater Mode */}
            {viewMode === 'theater' && activeAudioUrl && (
                <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                   <div className="flex justify-center">
                      <button 
                        onClick={() => isPlaying ? audioRef.current?.pause() : audioRef.current?.play()}
                        className="bg-white text-black rounded-full p-4 hover:scale-105 transition-transform"
                      >
                         {isPlaying ? <PauseIcon /> : <PlayIcon />}
                      </button>
                   </div>
                </div>
            )}
          </div>
          
          {/* Hidden Audio Element (Master Controller) */}
          <audio 
            ref={audioRef} 
            src={activeAudioUrl || undefined} 
            className={viewMode === 'theater' ? 'hidden' : 'w-full h-8 mt-2'}
            controls={viewMode !== 'theater'}
          />
           
          {viewMode !== 'theater' && (
             <p className="text-xs text-center text-gray-500">
                Audio controls video playback for synchronization.
             </p>
          )}
        </div>

        {/* Results List */}
        <div className={`${viewMode === 'theater' ? 'max-w-4xl mx-auto w-full' : 'lg:col-span-2'} overflow-hidden rounded-xl border border-gray-700 bg-gray-800/30`}>
          <table className="w-full text-left text-sm text-gray-400">
            <thead className="bg-gray-900/80 text-gray-200 font-medium uppercase backdrop-blur-sm">
              <tr>
                <th className="px-6 py-4">Language</th>
                <th className="px-6 py-4 w-1/2">Smart Dub Script (Time-Matched)</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700/50">
              {results.map((result) => {
                const langName = AVAILABLE_LANGUAGES.find((l) => l.code === result.language)?.name || result.language;
                const isActive = activeAudioUrl === result.audioUrl;

                return (
                  <tr key={result.language} className={`transition-colors ${isActive ? 'bg-purple-900/20' : 'hover:bg-gray-700/30'}`}>
                    <td className="px-6 py-4 font-medium text-white">
                      <div className="flex items-center gap-3">
                         <span className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-xs font-bold">
                            {result.language.toUpperCase()}
                         </span>
                         <span>{langName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="line-clamp-2 text-gray-300 font-mono text-xs leading-relaxed" title={result.text}>
                        {result.text}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        <button
                          onClick={() => handlePreview(result)}
                          className={`
                            flex items-center gap-2 px-3 py-2 rounded-lg font-medium transition-all text-xs
                            ${isActive && isPlaying 
                              ? 'bg-purple-500 text-white' 
                              : 'bg-gray-700 text-gray-300 hover:bg-gray-600 hover:text-white'}
                          `}
                        >
                          {isActive && isPlaying ? 'Pause' : 'Preview'}
                        </button>

                        <button
                          onClick={() => downloadMergedVideo(result)}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg font-medium transition-all text-xs bg-green-700 hover:bg-green-600 text-white"
                          title="Merge & Download Video"
                        >
                          <DownloadIcon />
                          <span>Merge Video</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ResultsTable;