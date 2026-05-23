import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Settings, ZoomIn, Camera, Volume2, Loader2 } from 'lucide-react';

// Utility to check video URL CORS by attempting fetch HEAD
const checkVideoUrl = async (url) => {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    return res.ok && res.headers.get('content-type')?.startsWith('video');
  } catch (e) {
    return false;
  }
};

// Synthetic CSS feed component (fallback)
const SyntheticFeed = ({ density, feedLabel }) => {
  const now = new Date();
  const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return (
    <div className="relative w-full h-0 pb-[56.25%] bg-gradient-to-b from-[#111] via-[#222] to-[#111] overflow-hidden rounded-lg shadow-lg">
      {/* Animated gradient */}
      <div className="absolute inset-0 animate-synthetic-bg" />
      {/* Floating dots representing people */}
      <div className="absolute inset-0">
        {[...Array(30)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 bg-white rounded-full opacity-70"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animation: `dotFloat ${3 + Math.random() * 2}s infinite ease-in-out`
            }}
          />
        ))}
      </div>
      {/* Scanline overlay */}
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(0deg, rgba(0,0,0,0) 48%, rgba(255,255,255,0.08) 50%, rgba(0,0,0,0) 52%)', backgroundSize: '100% 4px', animation: 'scanline 3s infinite' }} />
      {/* Grid overlay */}
      <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
      {/* Top‑left overlays */}
      <div className="absolute top-2 left-2 flex items-center space-x-2 text-xs text-white">
        <span className="flex items-center space-x-1"><span className="w-2 h-2 bg-red-600 rounded-full" /> REC</span>
        <span>{timestamp}</span>
      </div>
      {/* Top‑right zone label */}
      <div className="absolute top-2 right-2 bg-black/40 text-xs text-white px-2 py-0.5 rounded">
        {feedLabel}
      </div>
      {/* Bottom‑left density badge */}
      <div className="absolute bottom-2 left-2 bg-black/40 text-xs text-white px-2 py-0.5 rounded">
        Density: {density}%
      </div>
      {/* Bottom‑right camera ID */}
      <div className="absolute bottom-2 right-2 text-xs text-white/70">
        {`CAM-${feedLabel.replace(/\s+/g, '').toUpperCase()}`}
      </div>
    </div>
  );
};

// Individual feed card component
const VideoFeedCard = ({ feedId, feedLabel, density = 0, feedType, videoUrl }) => {
  const [useSynthetic, setUseSynthetic] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const videoRef = useRef(null);

  // Attempt to verify video URL on mount
  useEffect(() => {
    let cancelled = false;
    if (videoUrl) {
      checkVideoUrl(videoUrl).then((ok) => {
        if (!cancelled && !ok) setUseSynthetic(true);
      });
    } else {
      setUseSynthetic(true);
    }
    return () => { cancelled = true; };
  }, [videoUrl]);

  const handleExpand = () => setIsExpanded(true);
  const handleClose = () => setIsExpanded(false);

  const handleAIAnalyze = async () => {
    // Placeholder – in real app call Gemini service with feed specifics
    console.log('AI ANALYSIS requested for', feedId);
  };

  return (
    <>
      <motion.div
        className="cursor-pointer rounded-lg overflow-hidden shadow-lg bg-black"
        whileHover={{ scale: 1.02 }}
        onClick={handleExpand}
      >
        {useSynthetic ? (
          <SyntheticFeed density={density} feedLabel={feedLabel} />
        ) : (
          <div className="relative w-full h-0 pb-[56.25%]">
            <video
              ref={videoRef}
              className="absolute inset-0 w-full h-full object-cover"
              autoPlay
              muted
              loop
              onError={() => setUseSynthetic(true)}
            >
              <source src={videoUrl} type="video/mp4" />
            </video>
          </div>
        )}
        {/* Overlays (same as synthetic) */}
        <div className="absolute top-2 left-2 flex items-center space-x-2 text-xs text-white">
          <span className="flex items-center space-x-1"><span className="w-2 h-2 bg-red-600 rounded-full" /> REC</span>
          <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
        <div className="absolute top-2 right-2 bg-black/40 text-xs text-white px-2 py-0.5 rounded">
          {feedLabel}
        </div>
        <div className="absolute bottom-2 left-2 bg-black/40 text-xs text-white px-2 py-0.5 rounded">
          Density: {density}%
        </div>
        <div className="absolute bottom-2 right-2 text-xs text-white/70">
          {`CAM-${feedId.toUpperCase()}`}
        </div>
        {/* AI Analyse button overlay */}
        <button
          type="button"
          className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity bg-black/50 text-white"
          onClick={(e) => { e.stopPropagation(); handleAIAnalyze(); }}
        >
          AI ANALYSIS
        </button>
      </motion.div>

      {/* Expanded view modal */}
      {isExpanded && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4">
          <div className="relative w-full max-w-4xl bg-gray-900 rounded-lg overflow-hidden">
            <button
              className="absolute top-2 right-2 text-white/70 hover:text-white"
              onClick={handleClose}
            >
              ✕
            </button>
            {/* Full‑size video or synthetic */}
            <div className="w-full h-96 bg-black">
              {useSynthetic ? (
                <SyntheticFeed density={density} feedLabel={feedLabel} />
              ) : (
                <video
                  className="w-full h-full object-cover"
                  src={videoUrl}
                  autoPlay
                  muted
                  loop
                />
              )}
            </div>
            {/* Mock controls */}
            <div className="flex justify-center items-center space-x-4 py-2 bg-gray-800">
              <button className="text-white hover:text-ops-cyan"><Play size={20} /></button>
              <button className="text-white hover:text-ops-cyan"><Pause size={20} /></button>
              <button className="text-white hover:text-ops-cyan"><ZoomIn size={20} /></button>
              <button className="text-white hover:text-ops-cyan"><Camera size={20} /></button>
              <button className="text-white hover:text-ops-cyan"><Volume2 size={20} /></button>
              <button className="text-white hover:text-ops-cyan" onClick={handleAIAnalyze}>AI ANALYSIS</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// Container component that renders a grid of feeds – placeholder data for demo
const VideoFeedManager = () => {
  const demoFeeds = [
    { feedId: 'gate1', feedLabel: 'Gate 1 — Main Entry', density: 42, feedType: 'gate', videoUrl: 'https://www.pexels.com/video/download/854669/' },
    { feedId: 'stadium', feedLabel: 'Stadium Lights', density: 78, feedType: 'stadium', videoUrl: 'https://www.pexels.com/video/download/8775646/' },
    { feedId: 'gate2', feedLabel: 'Gate 2', density: 55, feedType: 'gate', videoUrl: 'https://www.pexels.com/video/download/4625606/' },
    { feedId: 'overhead', feedLabel: 'Overhead Crowd', density: 61, feedType: 'aerial', videoUrl: 'https://www.pexels.com/video/download/2795940/' },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
      {demoFeeds.map((feed) => (
        <VideoFeedCard key={feed.feedId} {...feed} />
      ))}
    </div>
  );
};

export default VideoFeedManager;
