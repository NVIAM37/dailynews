import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import {
  ArrowLeftIcon,
  PrinterIcon,
  ArrowTopRightOnSquareIcon,
  ClockIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import api from '../api/axios';
import { PageLoader } from '../components/Loader';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatDate = (d) =>
  d ? format(new Date(d), "EEEE, MMMM d, yyyy") : '';

const estimateReadTime = (text = '') =>
  Math.max(1, Math.ceil(text.split(/\s+/).length / 200));

// ─── Paragraph renderer — breaks content into chunks for columns ──────────────
const splitIntoParagraphs = (text = '', chunks = 3) => {
  const paras = text.split(/\n+/).filter(Boolean);
  if (paras.length < 2) {
    // If no newlines, split by sentences
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    const size = Math.ceil(sentences.length / chunks);
    return Array.from({ length: chunks }, (_, i) =>
      sentences.slice(i * size, (i + 1) * size).join(' ')
    ).filter(Boolean);
  }
  const size = Math.ceil(paras.length / chunks);
  return Array.from({ length: chunks }, (_, i) =>
    paras.slice(i * size, (i + 1) * size).join('\n\n')
  ).filter(Boolean);
};

// ─── Ornamental divider ───────────────────────────────────────────────────────
const OrnamentDivider = ({ className = '' }) => (
  <div className={`flex items-center gap-3 ${className}`}>
    <div className="flex-1 h-px bg-gray-800" />
    <span className="text-gray-500 text-xs tracking-[0.5em] font-serif select-none">✦ ✦ ✦</span>
    <div className="flex-1 h-px bg-gray-800" />
  </div>
);

const ThinRule = ({ className = '' }) => (
  <div className={`h-px bg-gray-800 ${className}`} />
);
const ThickRule = ({ className = '' }) => (
  <div className={`h-[3px] bg-gray-900 ${className}`} />
);

// ─── Pull‑quote block ─────────────────────────────────────────────────────────
const PullQuote = ({ text }) => {
  const first = text?.split(/[.!?]/)[0] || '';
  if (!first) return null;
  return (
    <blockquote className="border-l-4 border-r-4 border-gray-800 mx-4 px-6 py-3 my-4 text-center">
      <p className="font-serif text-xl italic leading-relaxed text-gray-800">
        "{first.trim()}."
      </p>
    </blockquote>
  );
};

// ─── Secondary news mini‑card ─------------------------------------------------
const MiniStory = ({ item, index }) => {
  if (!item) return null;
  return (
    <Link to={`/news/${item.id}`} className="group block">
      <div className={`${index > 0 ? 'border-t border-gray-300 pt-3 mt-3' : ''}`}>
        <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-gray-500">
          {item.category}
        </span>
        <h4 className="font-serif text-sm font-bold leading-snug text-gray-900 group-hover:underline mt-0.5 line-clamp-3">
          {item.title}
        </h4>
        <p className="text-[11px] text-gray-500 mt-1 line-clamp-2 leading-relaxed">
          {item.description}
        </p>
        <span className="text-[10px] text-gray-400 mt-1 block">
          {item.createdAt ? format(new Date(item.createdAt), 'MMM d') : ''}
        </span>
      </div>
    </Link>
  );
};

// ─── Newspaper Page ────────────────────────────────────────────────────────────
const Newspaper = () => {
  const navigate = useNavigate();
  const [featured, setFeatured] = useState(null);
  const [sideStories, setSideStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // 1. Fetch featured/headline article
        const featuredRes = await api.get('/news/featured');
        const featuredArticle = featuredRes.data;
        setFeatured(featuredArticle);

        // 2. Fetch a batch of articles for sidebar stories (exclude featured)
        const allRes = await api.get('/news', { params: { limit: 7 } });
        const others = (allRes.data.news || []).filter(
          (n) => n.id !== featuredArticle?.id
        );
        setSideStories(others.slice(0, 6));
      } catch (err) {
        console.error('Newspaper fetch error:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handlePrint = () => window.print();

  if (loading) return <PageLoader />;

  if (error || !featured) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center text-center px-4"
        style={{ background: '#F5F1E8', fontFamily: "'Playfair Display', Georgia, serif" }}
      >
        <p className="text-4xl mb-4">📰</p>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">The Press is Quiet Today</h2>
        <p className="text-gray-600 mb-6 text-sm">
          Could not load the newspaper. Check your connection or publish an article first.
        </p>
        <button
          onClick={() => navigate('/')}
          className="px-6 py-2 bg-gray-900 text-white rounded text-sm font-semibold hover:bg-gray-700 transition-colors"
        >
          Back to DailyNews
        </button>
      </div>
    );
  }

  const paragraphs = splitIntoParagraphs(featured.content || featured.description || '', 3);
  const leftCol = paragraphs[0] || '';
  const rightCol = paragraphs[2] || paragraphs[1] || '';
  const middlePara = paragraphs[1] || '';
  const readTime = estimateReadTime(featured.content);
  const today = formatDate(new Date());
  const pubDate = formatDate(featured.createdAt);

  const leftSide = sideStories.slice(0, 3);
  const rightSide = sideStories.slice(3, 6);

  return (
    <>
      {/* ── Print-specific global styles ──────────────────────────── */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: #fff !important; }
          .newspaper-page { box-shadow: none !important; margin: 0 !important; padding: 1cm !important; }
        }
        .newspaper-bg {
          background-color: #F5F1E8;
          background-image:
            repeating-linear-gradient(
              0deg,
              transparent,
              transparent 27px,
              rgba(0,0,0,0.03) 27px,
              rgba(0,0,0,0.03) 28px
            );
        }
        .drop-cap::first-letter {
          float: left;
          font-family: 'Playfair Display', Georgia, serif;
          font-size: 4.2em;
          line-height: 0.78;
          padding-right: 8px;
          padding-top: 4px;
          color: #111;
          font-weight: 900;
        }
        .col-text {
          font-family: Georgia, 'Times New Roman', serif;
          font-size: 0.82rem;
          line-height: 1.65;
          color: #111;
          text-align: justify;
          hyphens: auto;
          white-space: pre-line;
        }
        .edition-serif {
          font-family: 'Playfair Display', Georgia, serif;
        }
      `}</style>

      {/* ── Outer wrapper ─────────────────────────────────────────── */}
      <div className="newspaper-bg min-h-screen py-6 px-2 sm:px-4 animate-fade-in">
        <div className="newspaper-page max-w-6xl mx-auto shadow-2xl" style={{ background: '#F5F1E8' }}>

          {/* ────────────── MASTHEAD ────────────────────────────────── */}
          <div className="px-6 sm:px-10 pt-8 pb-4">
            <ThickRule />
            <div className="flex items-center justify-between py-2">
              <div className="text-[10px] tracking-widest text-gray-500 edition-serif hidden sm:block">
                EST. 2024
              </div>
              <div className="text-center flex-1">
                <h1 className="edition-serif font-black text-5xl sm:text-7xl tracking-tight text-gray-900 leading-none">
                  DailyNews
                </h1>
                <p className="text-[10px] sm:text-xs uppercase tracking-[0.4em] text-gray-500 mt-1 edition-serif">
                  The World at Your Fingertips
                </p>
              </div>
              <div className="text-[10px] tracking-widest text-gray-500 edition-serif hidden sm:block text-right">
                VOL. I · NO. 1
              </div>
            </div>
            <ThickRule />
            <div className="flex items-center justify-between py-1.5">
              <span className="text-[11px] text-gray-600 edition-serif">{today}</span>
              <span className="text-[11px] text-gray-600 edition-serif hidden sm:block">
                {featured.category?.toUpperCase()} · {readTime} MIN READ
              </span>
              <div className="flex items-center gap-3 no-print">
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 text-[11px] text-gray-600 hover:text-gray-900 transition-colors edition-serif"
                >
                  <PrinterIcon className="w-3.5 h-3.5" /> Print
                </button>
                <button
                  onClick={() => navigate('/')}
                  className="flex items-center gap-1.5 text-[11px] text-gray-600 hover:text-gray-900 transition-colors edition-serif"
                >
                  <ArrowLeftIcon className="w-3.5 h-3.5" /> Exit
                </button>
              </div>
            </div>
            <ThickRule />
          </div>

          {/* ────────────── SECTION LABEL ───────────────────────────── */}
          <div className="px-6 sm:px-10 py-2">
            <div className="flex items-center gap-3">
              <span className="bg-gray-900 text-white text-[9px] font-bold uppercase tracking-[0.25em] px-3 py-1 edition-serif">
                {featured.category}
              </span>
              <div className="flex-1 h-px bg-gray-400" />
              <span className="text-[10px] text-gray-500 edition-serif">Front Page</span>
            </div>
          </div>

          {/* ────────────── HEADLINE ────────────────────────────────── */}
          <div className="px-6 sm:px-10 py-4 text-center border-b border-gray-400">
            <h2
              className="edition-serif font-black text-3xl sm:text-5xl lg:text-6xl leading-tight text-gray-900 tracking-tight"
              style={{ lineHeight: 1.08 }}
            >
              {featured.title}
            </h2>
            {featured.description && (
              <p className="text-base sm:text-lg text-gray-600 mt-3 leading-relaxed edition-serif font-normal italic max-w-3xl mx-auto">
                {featured.description}
              </p>
            )}
            <OrnamentDivider className="mt-4" />

            {/* Byline */}
            <div className="flex items-center justify-center gap-5 mt-3 flex-wrap">
              <span className="flex items-center gap-1.5 text-[11px] text-gray-600 uppercase tracking-widest edition-serif">
                <UserIcon className="w-3 h-3" />
                By <span className="font-bold">{featured.author || 'DailyNews Staff'}</span>
              </span>
              <span className="text-gray-300">|</span>
              <span className="flex items-center gap-1.5 text-[11px] text-gray-600 uppercase tracking-widest edition-serif">
                <ClockIcon className="w-3 h-3" />
                {pubDate}
              </span>
              <Link
                to={`/news/${featured.id}`}
                className="flex items-center gap-1 text-[11px] text-gray-600 hover:text-gray-900 underline underline-offset-2 edition-serif no-print"
              >
                Full Article <ArrowTopRightOnSquareIcon className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* ────────────── MAIN 3-COLUMN BODY ──────────────────────── */}
          <div className="px-4 sm:px-8 pt-6 pb-8">

            {/* Desktop: 3-col | Tablet: 2-col | Mobile: 1-col */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0 lg:divide-x lg:divide-gray-400">

              {/* ── LEFT COLUMN ─────────────────────────────────────── */}
              <div className="px-3 sm:px-5 pb-6 lg:pb-0">
                {/* Left sidebar stories */}
                <div className="mb-4 pb-4 border-b border-gray-400">
                  <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-gray-500 mb-2 edition-serif">
                    Also In The News
                  </p>
                  <div className="space-y-0">
                    {leftSide.map((item, i) => (
                      <MiniStory key={item.id} item={item} index={i} />
                    ))}
                    {leftSide.length === 0 && (
                      <p className="text-[11px] text-gray-400 italic">No additional stories.</p>
                    )}
                  </div>
                </div>

                {/* Left article text */}
                {leftCol && (
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-gray-500 mb-2 edition-serif">
                      Continued
                    </p>
                    <p className={`col-text drop-cap`}>{leftCol}</p>
                  </div>
                )}
              </div>

              {/* ── CENTRE COLUMN ───────────────────────────────────── */}
              <div className="px-3 sm:px-5 border-t lg:border-t-0 border-gray-400 pt-4 lg:pt-0 pb-6 lg:pb-0">
                {/* Hero Image */}
                <div className="mb-4">
                  <div className="relative overflow-hidden" style={{ aspectRatio: '4/3' }}>
                    <img
                      src={featured.imageUrl}
                      alt={featured.title}
                      className="w-full h-full object-cover grayscale-[15%] contrast-[1.05]"
                      loading="eager"
                    />
                  </div>
                  <p className="text-[10px] text-gray-500 edition-serif italic mt-1 text-center leading-snug">
                    {featured.author || 'DailyNews'} · {featured.category}
                  </p>
                </div>

                {/* Middle article text */}
                {middlePara && (
                  <p className="col-text">{middlePara}</p>
                )}

                {/* Pull quote from description */}
                {featured.description && <PullQuote text={featured.description} />}

                {/* Tags */}
                {featured.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-4">
                    {featured.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[9px] font-bold uppercase tracking-widest border border-gray-400 text-gray-600 px-2 py-0.5 edition-serif"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* ── RIGHT COLUMN ────────────────────────────────────── */}
              <div className="px-3 sm:px-5 border-t lg:border-t-0 border-gray-400 pt-4 lg:pt-0">
                {/* Right article text */}
                {rightCol && (
                  <div className="mb-4 pb-4 border-b border-gray-400">
                    <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-gray-500 mb-2 edition-serif">
                      Continued from Front
                    </p>
                    <p className="col-text">{rightCol}</p>
                  </div>
                )}

                {/* More stories */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-gray-500 edition-serif whitespace-nowrap">
                      More Stories
                    </p>
                    <div className="flex-1 h-px bg-gray-400" />
                  </div>
                  <div className="space-y-0">
                    {rightSide.map((item, i) => (
                      <MiniStory key={item.id} item={item} index={i} />
                    ))}
                    {rightSide.length === 0 && leftSide.length === 0 && (
                      <p className="text-[11px] text-gray-400 italic edition-serif">Publish more articles to populate this edition.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* ── FOOTER RULE ─────────────────────────────────────────── */}
            <OrnamentDivider className="mt-8 mb-4" />
            <div className="flex items-center justify-between flex-wrap gap-3">
              <p className="text-[10px] text-gray-500 edition-serif">
                © {new Date().getFullYear()} DailyNews · All Rights Reserved
              </p>
              <div className="flex items-center gap-4 no-print">
                <Link
                  to={`/news/${featured.id}`}
                  className="text-[11px] font-bold text-gray-800 hover:underline edition-serif flex items-center gap-1"
                >
                  Read Full Article <ArrowTopRightOnSquareIcon className="w-3 h-3" />
                </Link>
                <button
                  onClick={() => navigate('/')}
                  className="text-[11px] font-bold text-gray-800 hover:underline edition-serif flex items-center gap-1"
                >
                  <ArrowLeftIcon className="w-3 h-3" /> Back to DailyNews
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </>
  );
};

export default Newspaper;
