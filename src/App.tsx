import React, { useState, useRef, useCallback, useEffect } from 'react';
import { UploadCloud, Loader2, IndianRupee, RefreshCw, Camera, Sparkles, Cpu, Coins, Settings2 } from 'lucide-react';
import './App.css';

// Declare cv so TypeScript doesn't complain
declare const cv: any;

const App: React.FC = () => {
  const [image, setImage] = useState<string | null>(null);
  const [coinValue, setCoinValue] = useState<number>(5);
  const [coinCount, setCoinCount] = useState<number | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [cvReady, setCvReady] = useState(false);
  
  // Technical features to cycle through
  const techFeatures = [
    "INTELLIGENT INR DETECTION",
    "OPENCV.JS POWERED",
    "HOUGH TRANSFORM ENGINE",
    "REAL-TIME CV TUNING",
    "GEOMETRIC SHAPE ANALYSIS"
  ];
  const [currentFeatureIndex, setCurrentFeatureIndex] = useState(0);

  // Ultimate Hough Circle Parameters
  const [sensitivity, setSensitivity] = useState<number>(75); // Inverted param2 (Higher = more sensitive)
  const [minDist, setMinDist] = useState<number>(20); // Very important for touching coins
  const [minRadius, setMinRadius] = useState<number>(10); // Minimum size of a coin
  const [maxRadius, setMaxRadius] = useState<number>(40); // Maximum size of a coin
  const [edgeThreshold, setEdgeThreshold] = useState<number>(80); // param1 (Canny upper threshold)
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const srcMatRef = useRef<any>(null);

  useEffect(() => {
    const checkCv = setInterval(() => {
      if (typeof cv !== 'undefined' && cv.Mat) {
        setCvReady(true);
        clearInterval(checkCv);
      }
    }, 500);
    
    // Cycle through tech features every 3 seconds
    const featureInterval = setInterval(() => {
      setCurrentFeatureIndex((prev) => (prev + 1) % techFeatures.length);
    }, 3000);

    return () => {
      clearInterval(checkCv);
      clearInterval(featureInterval);
      if (srcMatRef.current) srcMatRef.current.delete();
    };
  }, []);

  // Re-run the scan instantly when parameters change
  useEffect(() => {
    if (image && srcMatRef.current) {
      executeHoughScan();
    }
  }, [sensitivity, minDist, minRadius, maxRadius, edgeThreshold]);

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
      const maxWidth = 800; // Standardize processing width
      let scale = 1;
      
      if (originalSrc.cols > maxWidth) {
        scale = maxWidth / originalSrc.cols;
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
      
      // 1. Convert to Grayscale
      cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY, 0);
      
      // 2. Add Contrast (helps separate shiny coins from background)
      gray.convertTo(gray, -1, 1.2, 10); 
      
      // 3. Median Blur (Excellent for removing salt/pepper noise like the diamond edges, while preserving circles)
      cv.medianBlur(gray, blurred, 5);
      
      // 4. Hough Circles
      let circles = new cv.Mat();
      
      // param2 is the accumulator threshold. Lower means more false circles.
      // We map our 1-100 sensitivity to a param2 range of roughly ~10 to ~80
      const param2 = Math.max(10, 100 - sensitivity);
      
      // Prevent crash if minDist is 0
      const safeMinDist = Math.max(1, minDist);
      
      cv.HoughCircles(
        blurred, 
        circles, 
        cv.HOUGH_GRADIENT, 
        1,               // dp
        safeMinDist,     // minDist (Crucial for overlapping coins!)
        edgeThreshold,   // param1 (Canny upper threshold)
        param2,          // param2 (Accumulator threshold)
        minRadius,       // minRadius
        maxRadius        // maxRadius
      );
      
      const count = circles.cols;
      
      // Draw the circles
      for (let i = 0; i < count; ++i) {
        let x = circles.data32F[i * 3];
        let y = circles.data32F[i * 3 + 1];
        let radius = circles.data32F[i * 3 + 2];
        let center = new cv.Point(x, y);
        
        // Draw the circle outline
        cv.circle(dst, center, radius, [0, 240, 255, 255], 3);
        // Draw the center dot
        cv.circle(dst, center, 2, [138, 43, 226, 255], -1);
      }
      
      cv.imshow(canvasRef.current, dst);
      setCoinCount(count);
      
      // Clean up memory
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
    if(fileInputRef.current) fileInputRef.current.value = '';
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
          <div style={{ color: 'var(--accent-purple)', marginTop: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <Loader2 size={16} className="spinner" /> 
            <small>Loading AI Engine...</small>
          </div>
        )}
      </header>

      <main className="main-content">
        {!image && (
          <div className="glass-panel upload-card">
            <div 
              className={`upload-area ${dragActive ? "drag-active" : ""}`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={(e) => {
                if ((e.target as HTMLElement).tagName !== 'BUTTON') fileInputRef.current?.click();
              }}
            >
              <input ref={fileInputRef} type="file" className="file-input" accept="image/*" onChange={handleChange} />
              <Cpu className="upload-icon" />
              <h3 className="upload-text">Drop a photo of uniform coins</h3>
              <p className="upload-hint">Works on complex backgrounds and touching coins.</p>
              <button className="btn btn-primary" style={{marginTop: '1.5rem'}} disabled={!cvReady} onClick={() => fileInputRef.current?.click()}>
                <Camera size={18} /> Select Photo
              </button>
            </div>
          </div>
        )}

        {image && (
          <div className="glass-panel" style={{ width: '100%', maxWidth: '1200px', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1.2fr) minmax(300px, 1fr)', gap: '2rem' }}>
              
              {/* Left Column: Image & Canvas */}
              <div>
                <div className="image-preview-container" style={{ marginBottom: 0, position: 'sticky', top: '2rem' }}>
                  <img ref={imageRef} src={image} alt="Original" style={{ display: 'none' }} crossOrigin="anonymous" />
                  <canvas 
                    ref={canvasRef} 
                    style={{ width: '100%', height: 'auto', borderRadius: '12px', border: '1px solid var(--glass-border)', display: 'block' }}
                  ></canvas>
                </div>
              </div>

              {/* Right Column: Controls */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                
                <div>
                  <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                    <Settings2 size={20} className="text-gradient" /> 
                    Live Hough AI Tuning
                  </h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                    For coins that touch or overlap, adjusting the "Distance" and "Size" is critical.
                  </p>

                  <div style={{ marginBottom: '1.2rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                      <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>1. Detection Sensitivity</label>
                      <span className="text-gradient">{sensitivity}%</span>
                    </div>
                    <input 
                      type="range" min="10" max="95" value={sensitivity} 
                      onChange={(e) => setSensitivity(parseInt(e.target.value))}
                      style={{ width: '100%', accentColor: 'var(--accent-cyan)' }}
                    />
                    <small style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Increase to find faint/shiny coins. Decrease to remove false circles on the background.</small>
                  </div>

                  <div style={{ marginBottom: '1.2rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                      <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>2. Minimum Distance Between Coins</label>
                      <span className="text-gradient">{minDist}px</span>
                    </div>
                    <input 
                      type="range" min="5" max="100" value={minDist} 
                      onChange={(e) => setMinDist(parseInt(e.target.value))}
                      style={{ width: '100%', accentColor: 'var(--accent-purple)' }}
                    />
                    <small style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>If coins are touching, set this to roughly the diameter of one coin. If it's too high, it will ignore coins next to each other!</small>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.2rem' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Min Radius</label>
                        <span className="text-gradient">{minRadius}px</span>
                      </div>
                      <input 
                        type="range" min="5" max="100" value={minRadius} 
                        onChange={(e) => setMinRadius(parseInt(e.target.value))}
                        style={{ width: '100%', accentColor: 'var(--accent-cyan)' }}
                      />
                    </div>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Max Radius</label>
                        <span className="text-gradient">{maxRadius}px</span>
                      </div>
                      <input 
                        type="range" min="10" max="150" value={maxRadius} 
                        onChange={(e) => setMaxRadius(parseInt(e.target.value))}
                        style={{ width: '100%', accentColor: 'var(--accent-cyan)' }}
                      />
                    </div>
                  </div>
                  <small style={{ color: 'var(--text-muted)', fontSize: '0.8rem', display: 'block', marginBottom: '1.2rem' }}>Set these to match the pixel size of your coins. Make the gap tight (e.g., Min 15, Max 30) to strictly only find coins.</small>

                  <div style={{ marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                      <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Edge Contrast (param1)</label>
                      <span className="text-gradient">{edgeThreshold}</span>
                    </div>
                    <input 
                      type="range" min="20" max="250" value={edgeThreshold} 
                      onChange={(e) => setEdgeThreshold(parseInt(e.target.value))}
                      style={{ width: '100%', accentColor: '#fff' }}
                    />
                  </div>
                </div>

                <hr style={{ border: 'none', borderTop: '1px solid var(--glass-border)' }} />

                <div>
                  <h3 style={{ marginBottom: '1rem' }}>Select Denomination</h3>
                  <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
                    {[1, 2, 5, 10, 20].map((val) => (
                      <button 
                        key={val}
                        className={`btn ${coinValue === val ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setCoinValue(val)}
                        style={{ padding: '0.5rem 1rem', borderRadius: '8px', flex: 1, minWidth: '60px', justifyContent: 'center' }}
                      >
                        ₹{val}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="stats-grid" style={{ marginBottom: 0, marginTop: 'auto' }}>
                  <div className="stat-box" style={{ padding: '1rem' }}>
                    <div className="stat-value text-gradient" style={{ fontSize: '2rem' }}>{coinCount ?? 0}</div>
                    <div className="stat-label">Coins Detected</div>
                  </div>
                  <div className="stat-box" style={{ padding: '1rem' }}>
                    <div className="stat-value text-gradient" style={{ fontSize: '2rem' }}>₹{totalValue}</div>
                    <div className="stat-label">Total Value</div>
                  </div>
                </div>
                
                <button className="btn btn-secondary" onClick={resetScanner} style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}>
                  <RefreshCw size={18} /> Upload New Photo
                </button>

              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
