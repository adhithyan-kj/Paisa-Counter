import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Loader2, RefreshCw, Camera, Settings2, Upload, X, ChevronDown, ChevronUp } from 'lucide-react';
import './App.css';

// Declare cv so TypeScript doesn't complain
declare const cv: any;

const App: React.FC = () => {
  const [image, setImage] = useState<string | null>(null);
  const [coinValue, setCoinValue] = useState<number>(5);
  const [coinCount, setCoinCount] = useState<number | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [cvReady, setCvReady] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Technical features to cycle through
  const techFeatures = [
    "INTELLIGENT DETECTION",
    "OPENCV.JS POWERED",
    "HOUGH TRANSFORM ENGINE",
    "REAL-TIME TUNING",
    "GEOMETRIC SHAPE ANALYSIS",
    "AI-DRIVEN CANNY OPTIMIZATION",
    "AI-ENHANCED RADIUS ESTIMATION",
    "SMART MEDIAN DENOISING",
    "INTELLIGENT CONTRAST MAPPING",
    "SMART OPTICAL CAPTURE LOGIC"
  ];
  const [currentFeatureIndex, setCurrentFeatureIndex] = useState(0);

  // Ultimate Hough Circle Parameters
  const [sensitivity, setSensitivity] = useState<number>(75);
  const [minDist, setMinDist] = useState<number>(20);
  const [minRadius, setMinRadius] = useState<number>(10);
  const [maxRadius, setMaxRadius] = useState<number>(40);
  const [edgeThreshold] = useState<number>(80);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const srcMatRef = useRef<any>(null);

  useEffect(() => {
    const checkCv = setInterval(() => {
      if (typeof cv !== 'undefined' && cv.Mat) {
        setCvReady(true);
        clearInterval(checkCv);
      }
    }, 500);

    const featureInterval = setInterval(() => {
      setCurrentFeatureIndex((prev) => (prev + 1) % techFeatures.length);
    }, 3000);

    return () => {
      clearInterval(checkCv);
      clearInterval(featureInterval);
      if (srcMatRef.current) srcMatRef.current.delete();
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (image && srcMatRef.current) {
      executeHoughScan();
    }
  }, [sensitivity, minDist, minRadius, maxRadius, edgeThreshold]);

  const startCamera = async () => {
    setCameraError(null);
    setIsCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera error:", err);
      setCameraError("Could not access camera. Please check permissions.");
      setIsCameraOpen(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setImage(dataUrl);
        stopCamera();
        setTimeout(() => initializeImageMat(), 100);
      }
    }
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const processImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setImage(e.target?.result as string);
      setCoinCount(null);
      setTimeout(() => {
        initializeImageMat();
      }, 100);
    };
    reader.readAsDataURL(file);
  };

  const initializeImageMat = () => {
    if (!imageRef.current) return;
    try {
      if (srcMatRef.current) srcMatRef.current.delete();
      let originalSrc = cv.imread(imageRef.current);
      const maxWidth = 800;
      if (originalSrc.cols > maxWidth) {
        let scale = maxWidth / originalSrc.cols;
        let dsize = new cv.Size(maxWidth, Math.round(originalSrc.rows * scale));
        srcMatRef.current = new cv.Mat();
        cv.resize(originalSrc, srcMatRef.current, dsize, 0, 0, cv.INTER_AREA);
        originalSrc.delete();
      } else {
        srcMatRef.current = originalSrc;
      }
      executeHoughScan();
    } catch (e) {
      console.error("Failed to initialize OpenCV Mat:", e);
    }
  };

  const executeHoughScan = () => {
    if (!srcMatRef.current || !canvasRef.current) return;
    try {
      let src = srcMatRef.current.clone();
      let dst = new cv.Mat();
      let gray = new cv.Mat();
      let blurred = new cv.Mat();
      src.copyTo(dst);
      cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY, 0);
      gray.convertTo(gray, -1, 1.2, 10);
      cv.medianBlur(gray, blurred, 5);
      let circles = new cv.Mat();
      const param2 = Math.max(10, 100 - sensitivity);
      const safeMinDist = Math.max(1, minDist);
      cv.HoughCircles(blurred, circles, cv.HOUGH_GRADIENT, 1, safeMinDist, edgeThreshold, param2, minRadius, maxRadius);
      const count = circles.cols;
      for (let i = 0; i < count; ++i) {
        let x = circles.data32F[i * 3];
        let y = circles.data32F[i * 3 + 1];
        let radius = circles.data32F[i * 3 + 2];
        cv.circle(dst, new cv.Point(x, y), radius, [0, 240, 255, 255], 3);
        cv.circle(dst, new cv.Point(x, y), 2, [138, 43, 226, 255], -1);
      }
      cv.imshow(canvasRef.current, dst);
      setCoinCount(count);
      src.delete(); dst.delete(); gray.delete(); blurred.delete(); circles.delete();
    } catch (err) {
      console.error("OpenCV Processing Error:", err);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processImage(e.dataTransfer.files[0]);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processImage(e.target.files[0]);
    }
  };

  const resetScanner = () => {
    setImage(null);
    setCoinCount(null);
    if (srcMatRef.current) {
      srcMatRef.current.delete();
      srcMatRef.current = null;
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
    stopCamera();
  };

  const totalValue = coinCount !== null ? coinCount * coinValue : 0;

  return (
    <div className="app-container">
      <header className="header">
        <h1>Paisa <span className="text-gradient">Counter</span></h1>
        <div className="feature-container">
          <span key={currentFeatureIndex} className="feature-text">
            {techFeatures[currentFeatureIndex]}
          </span>
        </div>
        {!cvReady && (
          <div className="cv-status">
            <Loader2 size={16} className="spinner" />
            <small>Loading AI Engine...</small>
          </div>
        )}
      </header>

      <main className="main-content">
        {!image && !isCameraOpen && (
          <div className="glass-panel upload-card main-capture-card">
            <div className="capture-options">
              <button className="btn btn-primary btn-large" disabled={!cvReady} onClick={startCamera}>
                <Camera size={24} /> Open Camera
              </button>

              <div className="divider">
                <span>OR</span>
              </div>

              <div
                className={`upload-area-mini ${dragActive ? "drag-active" : ""}`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input ref={fileInputRef} type="file" className="file-input" accept="image/*" onChange={handleChange} />
                <Upload size={20} />
                <span>Upload Photo</span>
              </div>
            </div>

            <p className="intro-text">
              Paisa Counter uses advanced computer vision to count your Indian Rupee coins.
              Just snap a photo and get the total value instantly!
            </p>
            {cameraError && <p className="error-text">{cameraError}</p>}
          </div>
        )}

        {isCameraOpen && (
          <div className="glass-panel camera-container">
            <div className="camera-view">
              <video ref={videoRef} autoPlay playsInline muted />
              <div className="camera-overlay">
              </div>
            </div>
            <div className="camera-controls">
              <button className="btn btn-secondary btn-icon" onClick={stopCamera}>
                <X size={24} />
              </button>
              <button className="btn btn-primary" onClick={capturePhoto} style={{ flex: 1, margin: '0 1rem' }}>
                <Camera size={24} /> Capture
              </button>
            </div>
          </div>
        )}

        {image && (
          <div className="glass-panel main-panel">
            <div className="content-grid">
              <div className="visual-column">
                <div className="image-preview-container">
                  <img ref={imageRef} src={image} alt="Original" style={{ display: 'none' }} crossOrigin="anonymous" />
                  <canvas ref={canvasRef} />
                </div>
              </div>

              <div className="controls-column">
                <div className="tuning-section">
                  <h3
                    className="section-title"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: 0, userSelect: 'none' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Settings2 size={20} className="text-gradient" />
                      Advanced Tuning
                    </div>
                    {showAdvanced ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </h3>

                  {showAdvanced && (
                    <div className="advanced-controls" style={{ marginTop: '1.5rem', animation: 'slideDown 0.3s ease-out' }}>
                      <div className="control-group">
                        <div className="control-label">
                          <span>Sensitivity</span>
                          <span className="text-gradient">{sensitivity}%</span>
                        </div>
                        <input type="range" min="10" max="95" value={sensitivity} onChange={(e) => setSensitivity(parseInt(e.target.value))} />
                      </div>

                      <div className="control-group">
                        <div className="control-label">
                          <span>Min Distance</span>
                          <span className="text-gradient">{minDist}px</span>
                        </div>
                        <input type="range" min="5" max="100" value={minDist} onChange={(e) => setMinDist(parseInt(e.target.value))} />
                      </div>

                      <div className="radius-grid">
                        <div className="control-group">
                          <div className="control-label"><span>Min Radius</span></div>
                          <input type="range" min="5" max="100" value={minRadius} onChange={(e) => setMinRadius(parseInt(e.target.value))} />
                        </div>
                        <div className="control-group">
                          <div className="control-label"><span>Max Radius</span></div>
                          <input type="range" min="10" max="150" value={maxRadius} onChange={(e) => setMaxRadius(parseInt(e.target.value))} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="denomination-section">
                  <h3>Select Value</h3>
                  <div className="denomination-grid">
                    {[1, 2, 5, 10, 20].map((val) => (
                      <button key={val} className={`btn ${coinValue === val ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setCoinValue(val)}>
                        ₹{val}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="results-grid">
                  <div className="result-box">
                    <div className="result-value text-gradient">{coinCount ?? 0}</div>
                    <div className="result-label">Coins</div>
                  </div>
                  <div className="result-box">
                    <div className="result-value text-gradient">₹{totalValue}</div>
                    <div className="result-label">Total</div>
                  </div>
                </div>

                <button className="btn btn-secondary btn-full" onClick={resetScanner}>
                  <RefreshCw size={18} /> New Photo
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="app-footer">
        Made with ❤️ By Adhithyan K J
      </footer>
    </div>
  );
}

export default App;
