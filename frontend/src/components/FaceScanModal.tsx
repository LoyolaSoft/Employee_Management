import React, { useEffect, useRef, useState } from 'react';
import * as faceapi from 'face-api.js';
import { X, Camera, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';

interface FaceScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (descriptor: Float32Array) => Promise<void> | void;
  title?: string;
}

type ScanState = 'initializing' | 'ready' | 'scanning' | 'processing' | 'success';

export default function FaceScanModal({ isOpen, onClose, onScanSuccess, title = "Face Scan" }: FaceScanModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [scanState, setScanState] = useState<ScanState>('initializing');
  const [error, setError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [livenessMessage, setLivenessMessage] = useState<string | null>(null);
  const keepRunningRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      keepRunningRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      keepRunningRef.current = false;
      stopVideo();
      setScanState('initializing');
      setError(null);
      setApiError(null);
      setLivenessMessage(null);
      return;
    }

    const loadModels = async () => {
      try {
        setScanState('initializing');
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
          faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
          faceapi.nets.faceRecognitionNet.loadFromUri('/models')
        ]);
        startVideo();
      } catch (err) {
        console.error("Error loading models", err);
        setError("Failed to load face recognition models.");
      }
    };

    loadModels();

    return () => {
      keepRunningRef.current = false;
      stopVideo();
    };
  }, [isOpen]);

  const startVideo = () => {
    navigator.mediaDevices.getUserMedia({ video: true })
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setScanState('ready');
      })
      .catch((err) => {
        console.error("Error accessing webcam", err);
        setError("Please allow camera access.");
      });
  };

  const stopVideo = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
  };

  const getEAR = (eye: faceapi.Point[]) => {
    const vertical1 = Math.hypot(eye[1].x - eye[5].x, eye[1].y - eye[5].y);
    const vertical2 = Math.hypot(eye[2].x - eye[4].x, eye[2].y - eye[4].y);
    const horizontal = Math.hypot(eye[0].x - eye[3].x, eye[0].y - eye[3].y);
    return (vertical1 + vertical2) / (2.0 * horizontal);
  };

  const handleVideoPlay = () => {
    if (!videoRef.current) return;
    setScanState('scanning');
    setLivenessMessage(null);
    setApiError(null);

    let hasBlinked = false;
    let framesWithOpenEyes = 0;
    keepRunningRef.current = true;
    let isDetecting = false;

    const detectLoop = async () => {
      if (!keepRunningRef.current || !videoRef.current) return;

      if (!isDetecting) {
        isDetecting = true;
        try {
          const detection = await faceapi.detectSingleFace(
            videoRef.current, 
            new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 })
          ).withFaceLandmarks().withFaceDescriptor();

          if (detection) {
            // Liveness Detection via Blink
            const leftEye = detection.landmarks.getLeftEye();
            const rightEye = detection.landmarks.getRightEye();
            const leftEAR = getEAR(leftEye);
            const rightEAR = getEAR(rightEye);
            const ear = (leftEAR + rightEAR) / 2.0;

            if (!hasBlinked) {
              if (ear > 0.23) {
                framesWithOpenEyes++;
              }
              
              if (framesWithOpenEyes > 2 && ear < 0.25) {
                hasBlinked = true;
              } else {
                if (isMountedRef.current) {
                  setLivenessMessage(framesWithOpenEyes > 2 ? "Please blink your eyes..." : "Keep your eyes open...");
                }
                isDetecting = false;
                if (keepRunningRef.current) requestAnimationFrame(detectLoop);
                return; // keep waiting for blink
              }
            }

            // Successfully verified liveness
            keepRunningRef.current = false;
            if (isMountedRef.current) {
              setScanState('processing');
              setLivenessMessage(null);
            }
            stopVideo();
            
            try {
              await onScanSuccess(detection.descriptor);
              if (isMountedRef.current) {
                setScanState('success');
                setTimeout(() => {
                  if (isMountedRef.current) onClose();
                }, 1500);
              }
            } catch (err: any) {
              if (isMountedRef.current) {
                setApiError(err.response?.data?.message || err.message || "Verification failed. Try again.");
                setScanState('ready');
                
                setTimeout(() => {
                  if (isMountedRef.current) {
                    setApiError(null);
                    startVideo();
                  }
                }, 3000);
              }
            }
          } else {
            if (isMountedRef.current) {
              setLivenessMessage("No face detected...");
            }
            isDetecting = false;
            if (keepRunningRef.current) requestAnimationFrame(detectLoop);
          }
        } catch (e) {
          isDetecting = false;
          if (keepRunningRef.current) requestAnimationFrame(detectLoop);
        }
      } else {
        if (keepRunningRef.current) requestAnimationFrame(detectLoop);
      }
    };

    detectLoop();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-6 text-center">
        <button onClick={onClose} className="absolute right-4 top-4 text-slate-400 hover:text-white transition-colors">
          <X className="h-5 w-5" />
        </button>
        
        <h3 className="text-xl font-semibold text-white mb-6 flex items-center justify-center">
          <Camera className="mr-2 h-5 w-5 text-purple-500" />
          {title}
        </h3>

        {error ? (
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-red-400 text-sm">
            {error}
          </div>
        ) : (
          <div className="relative mx-auto h-64 w-64 overflow-hidden rounded-full border-4 border-slate-800 shadow-inner bg-slate-950 transition-all duration-300">
            
            {/* Success Overlay */}
            {scanState === 'success' && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-green-500/20 backdrop-blur-sm animate-in fade-in duration-300">
                <CheckCircle2 className="h-16 w-16 text-green-400 mb-2" />
              </div>
            )}

            {/* Processing Overlay */}
            {scanState === 'processing' && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-purple-500/20 backdrop-blur-sm animate-in fade-in duration-300">
                <Loader2 className="h-12 w-12 text-purple-400 animate-spin mb-2" />
              </div>
            )}

            {/* Initializing Overlay */}
            {scanState === 'initializing' && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-800">
                <Loader2 className="h-8 w-8 text-slate-400 animate-spin" />
              </div>
            )}
            
            {/* API Error Overlay */}
            {apiError && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-red-500/90 backdrop-blur-sm animate-in fade-in duration-300 p-4">
                <AlertCircle className="h-10 w-10 text-white mb-2" />
                <p className="text-white text-sm font-semibold leading-tight">{apiError}</p>
              </div>
            )}

            {/* Video Feed */}
            <video 
              ref={videoRef} 
              onPlay={handleVideoPlay}
              autoPlay 
              muted 
              playsInline
              className={`h-full w-full object-cover scale-x-[-1] transition-opacity duration-300 ${(scanState === 'processing' || scanState === 'success') ? 'opacity-30' : 'opacity-100'}`}
            />
            
            {/* Scanning Ring Animation */}
            {scanState === 'scanning' && !apiError && (
              <div className="absolute inset-0 z-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin shadow-[0_0_15px_rgba(168,85,247,0.5)]"></div>
            )}
          </div>
        )}
        
        <div className="mt-8 h-6">
          {scanState === 'initializing' && <p className="text-sm font-medium text-slate-400 animate-pulse">Loading AI Models...</p>}
          {scanState === 'ready' && !apiError && <p className="text-sm font-medium text-slate-300">Position your face in the circle.</p>}
          {scanState === 'scanning' && !apiError && (
             <p className="text-sm font-medium text-purple-400 animate-pulse">
               {livenessMessage || "Scanning face..."}
             </p>
          )}
          {scanState === 'processing' && <p className="text-sm font-medium text-purple-400 animate-pulse">Processing Biometrics...</p>}
          {scanState === 'success' && <p className="text-sm font-medium text-green-400">Success!</p>}
        </div>
      </div>
    </div>
  );
}
