import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import HTMLFlipBook from 'react-pageflip';
import { pdfjs, Document, Page as PdfPage } from 'react-pdf';
import api from '../api/axios';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeftIcon, 
  ChevronLeftIcon, 
  ChevronRightIcon, 
  MagnifyingGlassPlusIcon, 
  MagnifyingGlassMinusIcon,
  ArrowsPointingOutIcon,
  FolderArrowDownIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

// Configure PDF.js worker - Highly reliable CDN strategy for React-PDF
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

// Import required CSS for PDF layers
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

const MagazineViewer = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const bookRef = useRef(null);
  const containerRef = useRef(null);
  
  // State
  const [magazine, setMagazine] = useState(null);
  const [numPages, setNumPages] = useState(null);
  const [pagesReady, setPagesReady] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  // Dynamic Base URL logic
  const getBackendUrl = () => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    return apiUrl.replace('/api', '');
  };

  const BASE_URL = getBackendUrl();

  // Resize listener
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Fetch Magazine Metadata
  const fetchMagazine = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      console.log(`[Viewer] Fetching magazine ${id}...`);
      const response = await api.get(`/magazines/${id}`);
      setMagazine(response.data);

      try {
        const accessRes = await api.get(`/magazines/${id}/access`);
        if (accessRes.data.url) {
          setMagazine((prev) => ({ ...prev, filePath: accessRes.data.url }));
        }
      } catch (accessErr) {
        if (accessErr.response && accessErr.response.status === 403) {
          setError("Payment required to view this magazine. Please purchase access.");
        } else if (accessErr.response && accessErr.response.status === 401) {
          setError("Login required to view this magazine.");
        } else {
          setError("Failed to fetch magazine access format.");
        }
      }
    } catch (err) {
      console.error('[Viewer] Fetch Error:', err);
      setError("Failed to load magazine info. Please try again.");
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchMagazine();
  }, [fetchMagazine]);

  // Document Handlers
  const onDocumentLoadSuccess = ({ numPages }) => {
    console.log(`[Viewer] PDF Loaded: ${numPages} pages`);
    setNumPages(numPages);
    setPagesReady({});
  };

  const onDocumentLoadError = (err) => {
    console.error('[Viewer] PDF Load Error:', err);
    setError(`PDF Loading Failed: ${err.message}`);
    setIsLoading(false);
  };

  const onPageRenderSuccess = (pageIndex) => {
    console.log(`[Viewer] Page ${pageIndex + 1} Visible`);
    setPagesReady(prev => ({ ...prev, [pageIndex]: true }));
  };

  // Visibility Logic
  const allPagesReady = useMemo(() => {
    if (!numPages) return false;
    return Object.keys(pagesReady).length === numPages;
  }, [numPages, pagesReady]);

  useEffect(() => {
    if (allPagesReady && numPages > 0) {
      const timer = setTimeout(() => setIsLoading(false), 800);
      return () => clearTimeout(timer);
    }
  }, [allPagesReady, numPages]);

  // Watchdog Timer
  useEffect(() => {
    if (isLoading && numPages > 0) {
      const timeout = setTimeout(() => {
        if (isLoading && Object.keys(pagesReady).length > 0) {
          console.warn("[Viewer] Watchdog: Force-showing partial content");
          setIsLoading(false);
        }
      }, 15000);
      return () => clearTimeout(timeout);
    }
  }, [isLoading, numPages, pagesReady]);

  const onFlip = useCallback((e) => setCurrentPage(e.data), []);
  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.3, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.3, 0.5));
  
  const toggleFullscreen = () => {
    try {
      if (!document.fullscreenElement) containerRef.current.requestFullscreen();
      else document.exitFullscreen();
    } catch (e) {
      console.warn("Fullscreen toggle failed", e);
    }
  };

  const handleDownload = async () => {
    if (!magazine || !magazine.filePath) return;
    try {
      const token = localStorage.getItem('dailynews-token');
      const response = await api.get(magazine.filePath, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${magazine.title}.pdf`;
      document.body.appendChild(link);
      link.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(link);
    } catch (err) {
      console.error('Download failed', err);
    }
  };

  const isMobile = windowWidth < 900;
  const pdfUrl = useMemo(() => {
    if (!magazine || !magazine.filePath) return null;
    return magazine.filePath.startsWith('http') 
      ? magazine.filePath 
      : `${BASE_URL}${magazine.filePath}`;
  }, [magazine, BASE_URL]);

  const pdfOptions = useMemo(() => {
    if (!pdfUrl) return null;
    const token = localStorage.getItem('dailynews-token');
    return {
      url: pdfUrl,
      httpHeaders: { Authorization: `Bearer ${token}` }
    };
  }, [pdfUrl]);

  const handlePaywallAction = async (e) => {
    e.preventDefault();
    try {
      if (payState === 'login') {
        const formData = new FormData(e.target);
        const name = formData.get('name');
        const email = formData.get('email');
        const password = formData.get('password');
        
        let endpoint = name ? '/user/register' : '/user/login';
        const res = await api.post(endpoint, { name, email, password });
        
        if (res.data.token) {
           localStorage.setItem('dailynews-token', res.data.token);
           localStorage.setItem('dailynews-user', JSON.stringify(res.data.user || res.data));
           localStorage.setItem('dailynews-user-type', 'user');
           fetchMagazine(); // Re-evaluate access, now we expect a 403 (payment required) or success
        }
      } else if (payState === 'payment') {
         await api.post(`/user/buy-magazine/${id}`);
         fetchMagazine(); // Check access again, should now be 200
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Authentication failed');
    }
  };

  const [payState, setPayState] = useState('none');

  if (error) {
    return (
      <div className="fixed inset-0 bg-[#070707] flex flex-col items-center justify-center z-[100] px-6">
        <div className="bg-white/5 border border-white/10 p-10 rounded-3xl w-full max-w-sm backdrop-blur-3xl shadow-2xl">
          {payState === 'none' || error.includes('Login') ? (
            <motion.form initial={{ opacity: 0 }} animate={{ opacity: 1 }} onSubmit={(e) => { setPayState('login'); handlePaywallAction(e); }} className="flex flex-col gap-5">
              <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-2 text-white">
                 <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8V7a4 4 0 00-8 0v4h8z"></path></svg>
              </div>
              <h2 className="text-white text-xl font-black text-center mb-1 uppercase tracking-tight">Login Required</h2>
              <p className="text-slate-400 text-xs text-center font-medium mb-6">Access premium digital issues.</p>
              
              <div className="space-y-4">
                 <input type="text" name="name" placeholder="Name (Optional for Login)" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF6B4A]" />
                 <input type="email" name="email" required placeholder="Email Address" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF6B4A]" />
                 <input type="password" name="password" required placeholder="Password" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF6B4A]" />
              </div>
              
              <button type="submit" className="w-full py-4 mt-2 bg-white text-black font-black uppercase tracking-widest text-xs rounded-xl hover:bg-[#FF6B4A] hover:text-white transition-colors">
                 Continue
              </button>
            </motion.form>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-6 text-center">
              <div className="w-20 h-20 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mx-auto border border-emerald-500/20">
                 <span className="font-black text-3xl">$5</span>
              </div>
              <div>
                <h2 className="text-white text-xl font-black mb-1 uppercase tracking-tight">Purchase Issue</h2>
                <p className="text-slate-400 text-xs font-medium">Unlock full access to {magazine?.title || 'this magazine'}.</p>
              </div>
              <button onClick={(e) => { setPayState('payment'); handlePaywallAction(e); }} className="w-full py-4 bg-emerald-500 text-black font-black uppercase tracking-widest text-xs rounded-xl shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:scale-105 transition-transform">
                 Pay securely via Cashfree
              </button>
            </motion.div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="min-h-screen bg-[#070707] flex flex-col overflow-hidden select-none font-inter text-white"
    >
      {/* Loading Screen */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#070707] flex flex-col items-center justify-center z-[100]"
          >
            <div className="relative mb-12">
              <div className="w-24 h-24 border-4 border-white/5 rounded-full"></div>
              <div className="absolute inset-0 w-24 h-24 border-4 border-[#FF6B4A] border-t-transparent rounded-full animate-spin shadow-[0_0_40px_rgba(255,107,74,0.3)]"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-[#FF6B4A] font-black text-xs">
                  {numPages
                    ? Math.round(
                        (Object.keys(pagesReady).length / numPages) * 100,
                      )
                    : 0}
                  %
                </span>
              </div>
            </div>
            <div className="text-center">
              <h3 className="text-white font-black tracking-[0.3em] uppercase text-[10px] mb-4 animate-pulse">
                Initializing Pages
              </h3>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest px-6 py-3 bg-white/5 rounded-2xl border border-white/5">
                {numPages
                  ? `Rendering ${Object.keys(pagesReady).length} of ${numPages}`
                  : "Locating digital source..."}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hidden Master Rendering Pass */}
      <div
        style={{
          position: "fixed",
          top: -10000,
          left: -10000,
          pointerEvents: "none",
          opacity: 0,
        }}
      >
        {pdfOptions && (
          <Document
            file={pdfOptions}
            onLoadSuccess={onDocumentLoadSuccess}
            onLoadError={onDocumentLoadError}
            loading={null}
          >
            {numPages &&
              Array.from(new Array(numPages), (_, i) => (
                <PdfPage
                  key={`master_${i}`}
                  pageNumber={i + 1}
                  onRenderSuccess={() => onPageRenderSuccess(i)}
                  width={200}
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                />
              ))}
          </Document>
        )}
      </div>

      {/* Controls Header */}
      {!isLoading && (
        <motion.div
          initial={{ y: -60 }}
          animate={{ y: 0 }}
          className="h-16 bg-black/80 backdrop-blur-3xl border-b border-white/5 flex items-center justify-between px-6 z-50 fixed top-0 w-full"
        >
          <div className="flex items-center gap-5">
            <button
              onClick={() => navigate("/magazines")}
              className="p-2 bg-white/5 rounded-xl text-white/40 hover:text-white hover:bg-[#FF6B4A]/20 hover:text-[#FF6B4A] transition-all"
            >
              <ArrowLeftIcon className="w-4 h-4" />
            </button>
            <div className="w-px h-6 bg-white/5"></div>
            <div>
              <h1 className="text-white font-black text-xs tracking-tighter uppercase truncate max-w-[200px]">
                {magazine?.title}
              </h1>
              <p className="text-[#FF6B4A] text-[9px] font-black tracking-widest uppercase mt-0.5">
                {isMobile
                  ? `P. ${currentPage + 1}`
                  : `P. ${currentPage + 1}-${currentPage + 2}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden lg:flex bg-white/5 rounded-2xl p-1 border border-white/5">
              <button
                onClick={handleZoomOut}
                className="p-2 text-white/40 hover:text-white transition-colors"
              >
                <MagnifyingGlassMinusIcon className="w-4 h-4" />
              </button>
              <div className="px-2 flex items-center text-[9px] font-black text-white/40 min-w-[45px] justify-center tracking-widest uppercase">
                {Math.round(zoom * 100)}%
              </div>
              <button
                onClick={handleZoomIn}
                className="p-2 text-white/40 hover:text-white transition-colors"
              >
                <MagnifyingGlassPlusIcon className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={toggleFullscreen}
              className="p-2.5 bg-white/5 text-white/40 hover:text-white hover:bg-white/10 rounded-2xl border border-white/5"
            >
              <ArrowsPointingOutIcon className="w-4 h-4" />
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 bg-[#FF6B4A] text-white px-5 py-2.5 rounded-2xl text-[10px] font-black shadow-2xl shadow-[#FF6B4A]/20 hover:scale-105 transition-all"
            >
              <FolderArrowDownIcon className="w-4 h-4" />{" "}
              <span className="hidden md:inline uppercase tracking-widest">
                Download
              </span>
            </button>
          </div>
        </motion.div>
      )}

      {/* Main Viewport */}
      {!isLoading && pdfUrl && (
        <div
          className={`flex-1 flex items-center justify-center p-4 transition-all duration-700 mt-16 pb-32 relative ${zoom > 1 ? "overflow-auto" : "overflow-hidden"}`}
        >
          <div
            className="transition-transform duration-300 ease-out flex items-center justify-center h-full w-full"
            style={{
              transform: zoom > 1 ? `scale(${zoom})` : "none",
              transformOrigin: "center center",
            }}
          >
            <HTMLFlipBook
              key={`${id}-${numPages}-${isMobile}-${zoom}`}
              width={250}
              height={350}
              minWidth={250}
              maxWidth={800}
              minHeight={350}
              maxHeight={1000}
              mobileScrollSupport={true}
              onFlip={onFlip}
              usePortrait={isMobile}
              className="magazine-stack"
              ref={bookRef}
              drawShadow={true}
              flippingTime={1000}
              useMouseEvents={zoom === 1}
              startPage={0}
              disableFlipByClick={zoom > 1}
            >
              {[...Array(numPages || 0)].map((_, index) => (
                <div
                  key={index}
                  className="page-container bg-white relative shadow-2xl overflow-hidden"
                  style={{
                    width: "250px",
                    height: "350px",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Document file={pdfOptions} loading={null}>
                    <PdfPage
                      pageNumber={index + 1}
                      width={250}
                      renderTextLayer={false}
                      renderAnnotationLayer={false}
                      className="pdf-page-content"
                    />
                  </Document>
                  {/* Spine effect Overlay */}
                  <div
                    className={`absolute top-0 bottom-0 w-16 pointer-events-none z-10 opacity-30 ${index % 2 === 0 ? "right-0 bg-gradient-to-l from-black/50 via-black/10 to-transparent" : "left-0 bg-gradient-to-r from-black/50 via-black/10 to-transparent"}`}
                  ></div>
                </div>
              ))}
            </HTMLFlipBook>
          </div>
        </div>
      )}

      {/* Navigation Footer */}
      {!isLoading && (
        <div className="fixed bottom-0 left-0 right-0 p-8 z-50 pointer-events-none">
          <div className="max-w-md mx-auto flex items-center gap-5 bg-black/60 backdrop-blur-3xl border border-white/5 p-3 rounded-[2.5rem] shadow-2xl pointer-events-auto">
            <button
              onClick={() => bookRef.current?.pageFlip().flipPrev()}
              className="p-3 text-white/30 hover:text-white hover:bg-white/10 rounded-3xl transition-all"
            >
              <ChevronLeftIcon className="w-6 h-6" />
            </button>
            <div className="flex-1 px-4 text-center">
              <div className="flex items-center justify-between mb-2">
                <span className="text-white font-black text-xs tracking-tighter">
                  PAGE {currentPage + 1}
                </span>
                <span className="text-white/20 font-black text-[9px] tracking-widest">
                  {numPages} TOTAL
                </span>
              </div>
              <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-[#FF6B4A]"
                  animate={{
                    width: `${((currentPage + 1) / (numPages || 1)) * 100}%`,
                  }}
                />
              </div>
            </div>
            <button
              onClick={() => bookRef.current?.pageFlip().flipNext()}
              className="p-3 text-white/30 hover:text-white hover:bg-white/10 rounded-3xl transition-all"
            >
              <ChevronRightIcon className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}

      <style>{`
        .magazine-stack { filter: drop-shadow(0 40px 100px rgba(0,0,0,0.8)); }
        .page-container { border: 1px solid rgba(0,0,0,0.05); }
        .pdf-page-content canvas { width: 100% !important; height: auto !important; }
      `}</style>
    </div>
  );
};

export default MagazineViewer;
