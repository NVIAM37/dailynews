import React, { useEffect, useState, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CalendarIcon, EyeIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline';
import { format } from 'date-fns';

// Set up worker for PDF.js - Use local worker from node_modules for reliability in Vite
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

const MagazineCard = ({ magazine, onClick }) => {
  const [thumbnail, setThumbnail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;
    const generateThumbnail = async (retryCount = 0) => {
      try {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        const backendUrl = apiUrl.replace('/api', '');
        const filePath = `${apiUrl}/magazines/${magazine.id}/cover`;

        console.log(`[MagCard] Rendering thumbnail: ${filePath} (Retry: ${retryCount})`);

        const loadingTask = pdfjsLib.getDocument({
          url: filePath,
          disableRange: true, // Fetch entire file for thumbnail
        });
        
        const pdf = await loadingTask.promise;
        const page = await pdf.getPage(1);
        
        const viewport = page.getViewport({ scale: 0.6 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({
          canvasContext: context,
          viewport: viewport
        }).promise;

        if (isMounted) {
          setThumbnail(canvas.toDataURL('image/jpeg', 0.8));
          setLoading(false);
          setError(false);
        }
        
        // Cleanup PDF resources
        await pdf.destroy();
      } catch (err) {
        console.error(`[MagCard] Thumbnail Error (${magazine.title}):`, err);
        if (retryCount < 1 && isMounted) {
          setTimeout(() => generateThumbnail(retryCount + 1), 1500);
        } else if (isMounted) {
          setLoading(false);
          setError(true);
        }
      }
    };

    if (magazine?.filePath) {
      generateThumbnail();
    }

    return () => { isMounted = false; };
  }, [magazine.filePath]);

  return (
    <motion.div
      whileHover={{ y: -10, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-xl border border-slate-200 dark:border-white/5 transition-all duration-300 group cursor-pointer h-full flex flex-col"
      onClick={onClick ? onClick : () => navigate(`/magazine/${magazine.id}`)}
    >
      <div className="relative aspect-[3/4.2] overflow-hidden bg-slate-100 dark:bg-black">
        {loading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="text-[10px] text-slate-400 font-bold tracking-widest uppercase">Fetching Cover</p>
          </div>
        ) : error ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 p-6 text-center">
            <ExclamationCircleIcon className="w-10 h-10 mb-2 opacity-20" />
            <p className="text-xs font-bold uppercase tracking-tighter">Preview Unavailable</p>
          </div>
        ) : (
          <motion.img
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            src={thumbnail}
            alt={magazine.title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
        )}
        
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-6">
          <button className="bg-primary text-white py-3 rounded-2xl text-xs font-black flex items-center justify-center gap-2 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500 shadow-2xl">
            <EyeIcon className="w-4 h-4" />
            OPEN EDITION
          </button>
        </div>

        {/* Floating Label */}
        <div className="absolute top-4 left-4">
          <span className="bg-black/60 backdrop-blur-md text-white text-[9px] font-black px-2 py-1 rounded-lg border border-white/10 tracking-widest uppercase">
            Issue Vol. {new Date(magazine.createdAt).getMonth() + 1}
          </span>
        </div>
      </div>

      <div className="p-6 flex flex-col flex-1">
        <h3 className="font-serif text-xl font-black text-slate-900 dark:text-white line-clamp-1 mb-2 group-hover:text-primary transition-colors">
          {magazine.title}
        </h3>
        {magazine.description && (
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-4 leading-relaxed flex-1">
            {magazine.description}
          </p>
        )}
        
        <div className="pt-4 border-t border-slate-100 dark:border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <CalendarIcon className="w-3.5 h-3.5" />
            {format(new Date(magazine.createdAt), 'MMM yyyy')}
          </div>
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
        </div>
      </div>
    </motion.div>
  );
};

export default MagazineCard;
