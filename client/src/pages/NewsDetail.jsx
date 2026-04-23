import { useEffect, useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowLeftIcon, ClockIcon, EyeIcon, TagIcon, ShareIcon } from '@heroicons/react/24/outline';
import Navbar from '../components/Navbar';
import NewsCard from '../components/NewsCard';
import Footer from '../components/Footer';
import { PageLoader } from '../components/Loader';
import api from '../api/axios';

// ─── Helpers ───────────────────────────────────────────────────────────────────

/** Strip HTML tags and decode common entities → plain text for length measurement */
const stripHtml = (html) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Threshold (plain-text chars) above which we switch to a vertical layout.
 * Tune this number if needed — 380 chars ≈ ~3 average sentences.
 */
const LONG_THRESHOLD = 380;

/** Shared Tailwind prose class string used on all rendered HTML text */
const PROSE =
  'prose prose-lg prose-gray dark:prose-invert max-w-none ' +
  'prose-headings:font-serif prose-headings:text-gray-900 dark:prose-headings:text-white ' +
  'prose-p:text-gray-700 dark:prose-p:text-gray-300 prose-p:leading-[1.85] ' +
  'prose-a:text-accent prose-a:no-underline hover:prose-a:underline ' +
  'prose-blockquote:border-l-4 prose-blockquote:border-accent ' +
  'prose-blockquote:bg-accent/5 prose-blockquote:rounded-r-xl prose-blockquote:py-2 prose-blockquote:px-4 ' +
  'prose-img:rounded-xl prose-img:shadow-lg';

// ─── ContentBlockRenderer ──────────────────────────────────────────────────────
const ContentBlockRenderer = ({ blocks }) => {
  if (!blocks || blocks.length === 0) return null;

  // Count only mixed blocks for alternation so pure blocks don't skew the pattern
  let mixedCount = 0;

  return (
    <div className="space-y-14 mt-10">
      {blocks.map((block, index) => {
        const hasText =
          block.text && block.text.trim() !== '' && block.text !== '<p><br></p>';
        const hasImage = block.imageUrl && block.imageUrl.trim() !== '';

        /* ── Pure image ──────────────────────────────────────────────────── */
        if (hasImage && !hasText) {
          return (
            <div
              key={index}
              className="content-block"
              style={{ animationDelay: `${index * 0.07}s` }}
            >
              <figure className="w-full overflow-hidden rounded-2xl shadow-xl">
                <img
                  src={block.imageUrl}
                  alt={`Content block ${index + 1}`}
                  className="w-full h-auto max-h-[450px] object-contain bg-gray-50 dark:bg-dark-border/20
                    transition-transform duration-500 hover:scale-[1.01]"
                />
              </figure>
            </div>
          );
        }

        /* ── Pure text ───────────────────────────────────────────────────── */
        if (hasText && !hasImage) {
          return (
            <div
              key={index}
              className="content-block"
              style={{ animationDelay: `${index * 0.07}s` }}
            >
              <div className={PROSE} dangerouslySetInnerHTML={{ __html: block.text }} />
            </div>
          );
        }

        /* ── Mixed: image + text ─────────────────────────────────────────── */
        if (hasText && hasImage) {
          const plainLen = stripHtml(block.text).length;
          const isLong   = plainLen > LONG_THRESHOLD; // → vertical layout
          const isEven   = mixedCount % 2 === 0;      // even → image left (horizontal)
          mixedCount++;

          /* ── VERTICAL layout (long text) ──────────────────────────────── */
          if (isLong) {
            return (
              <div
                key={index}
                className="content-block content-block--vertical
                  rounded-2xl overflow-hidden shadow-xl
                  border border-light-border dark:border-dark-border"
                style={{ animationDelay: `${index * 0.07}s` }}
              >
                {/* Full-width image, fixed hero height */}
                <div className="w-full overflow-hidden">
                  <img
                    src={block.imageUrl}
                    alt={`Block ${index + 1}`}
                    className="w-full h-auto min-h-[200px] max-h-[450px] object-contain bg-gray-50 dark:bg-dark-border/20
                      transition-transform duration-500 hover:scale-[1.02]"
                  />
                </div>

                {/* Text below — full width, comfortable padding */}
                <div className="px-7 py-8 bg-white dark:bg-dark-card">
                  {/* Accent underline */}
                  <div className="w-12 h-1 rounded-full bg-accent mb-5" />
                  <div className={PROSE} dangerouslySetInnerHTML={{ __html: block.text }} />
                </div>
              </div>
            );
          }

          /* ── HORIZONTAL layout (short / medium text) ──────────────────── */
          return (
            <div
              key={index}
              className={`content-block mixed-block
                flex flex-col lg:items-stretch
                ${isEven ? 'lg:flex-row' : 'lg:flex-row-reverse'}
                gap-0 rounded-2xl overflow-hidden shadow-xl
                border border-light-border dark:border-dark-border`}
              style={{ animationDelay: `${index * 0.07}s` }}
            >
              {/* Image column — 42% width, stretches to text height */}
              <div className="w-full lg:w-[42%] flex-shrink-0 min-h-[240px] lg:min-h-[300px]">
                <img
                  src={block.imageUrl}
                  alt={`Block ${index + 1}`}
                  className="w-full h-full object-contain bg-gray-50 dark:bg-dark-border/20"
                  style={{ minHeight: '240px' }}
                />
              </div>

              {/* Text column */}
              <div
                className="flex-1 min-w-0 flex flex-col justify-center
                  px-7 py-8 bg-white dark:bg-dark-card
                  border-t lg:border-t-0 border-light-border dark:border-dark-border"
              >
                {/* Accent bar — flips side to echo image position */}
                <div
                  className={`hidden lg:block w-10 h-1 rounded-full bg-accent mb-5
                    ${isEven ? '' : 'ml-auto'}`}
                />
                <div className={PROSE} dangerouslySetInnerHTML={{ __html: block.text }} />
              </div>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
};


// ─── NewsDetail ────────────────────────────────────────────────────────────────
const NewsDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [article, setArticle] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [readProgress, setReadProgress] = useState(0);
  const contentRef = useRef(null);

  useEffect(() => {
    const fetchArticle = async () => {
      setLoading(true);
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        const res = await api.get(`/news/${id}`);
        setArticle(res.data.news);
        setRelated(res.data.related || []);
      } catch (err) {
        console.error('Failed to fetch article:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchArticle();
  }, [id]);

  // Reading progress bar
  useEffect(() => {
    const handleScroll = () => {
      if (!contentRef.current) return;
      const el = contentRef.current;
      const totalHeight = el.scrollHeight;
      const scrolled = window.scrollY - el.offsetTop + window.innerHeight;
      const progress = Math.min(100, Math.max(0, (scrolled / totalHeight) * 100));
      setReadProgress(progress);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [article]);

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({ title: article?.title, url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
    }
  };

  if (loading) return <PageLoader />;
  if (!article) return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 flex flex-col items-center justify-center gap-4">
        <div className="text-6xl">📰</div>
        <h2 className="font-serif text-2xl font-bold text-gray-900 dark:text-white">Article not found</h2>
        <button onClick={() => navigate('/')} className="btn-primary">Go Home</button>
      </div>
      <Footer />
    </div>
  );

  const formattedDate = article.createdAt ? format(new Date(article.createdAt), 'MMMM d, yyyy · h:mm a') : '';
  const hasContentBlocks = Array.isArray(article.contentBlocks) && article.contentBlocks.length > 0;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Reading progress bar */}
      <div className="reading-progress" style={{ width: `${readProgress}%` }} />

      <Navbar />

      <main className="flex-1 animate-fade-in" ref={contentRef}>
        {/* ── Hero Banner ────────────────────────────────────────────────────── */}
        <div className="relative w-full h-[50vh] sm:h-[65vh] bg-gray-900 overflow-hidden">
          <img
            src={article.imageUrl}
            alt={article.title}
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/40 to-transparent" />

          <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10 max-w-5xl mx-auto">
            <div className="flex items-center gap-3 mb-4">
              <span className="category-badge text-sm">{article.category}</span>
              {article.isFeatured && (
                <span className="bg-yellow-500/90 text-white text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-sm">
                  ⭐ Featured
                </span>
              )}
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-black text-white leading-[1.1] text-balance">
              {article.title}
            </h1>
          </div>
        </div>

        {/* ── Article Body ───────────────────────────────────────────────────── */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
          {/* Meta row */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-6 border-b border-light-border dark:border-dark-border">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-full bg-accent flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                {article.author?.[0]?.toUpperCase() || 'D'}
              </div>
              <div>
                <p className="font-semibold text-gray-900 dark:text-white text-sm">
                  {article.author || 'DailyNews Staff'}
                </p>
                <div className="flex items-center gap-3 text-xs text-light-muted dark:text-dark-muted mt-0.5">
                  <span className="flex items-center gap-1">
                    <ClockIcon className="w-3.5 h-3.5" /> {formattedDate}
                  </span>
                  <span className="flex items-center gap-1">
                    <EyeIcon className="w-3.5 h-3.5" /> {article.views?.toLocaleString()} views
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleShare}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-light-border dark:border-dark-border text-gray-600 dark:text-gray-400 hover:border-accent hover:text-accent transition-all duration-200 text-sm"
              >
                <ShareIcon className="w-4 h-4" /> Share
              </button>
              <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-light-border dark:border-dark-border text-gray-600 dark:text-gray-400 hover:border-accent hover:text-accent transition-all duration-200 text-sm"
              >
                <ArrowLeftIcon className="w-4 h-4" /> Back
              </button>
            </div>
          </div>

          {/* Description pull-quote */}
          <p className="text-xl text-gray-600 dark:text-gray-400 leading-relaxed mb-8 font-light border-l-4 border-accent pl-5">
            {article.description}
          </p>

          {/* ── Content Blocks (new structured content) ─────────────────────── */}
          {hasContentBlocks ? (
            <ContentBlockRenderer blocks={article.contentBlocks} />
          ) : (
            /* ── Legacy plain content fallback ────────────────────────────── */
            <div
              className="prose prose-lg prose-gray dark:prose-invert max-w-none
                prose-headings:font-serif prose-headings:text-gray-900 dark:prose-headings:text-white
                prose-p:text-gray-700 dark:prose-p:text-gray-300 prose-p:leading-relaxed
                prose-a:text-accent prose-a:no-underline hover:prose-a:underline
                prose-img:rounded-xl prose-img:shadow-lg"
              dangerouslySetInnerHTML={{ __html: article.content?.replace(/\n/g, '<br />') }}
            />
          )}

          {/* Tags */}
          {article.tags?.length > 0 && (
            <div className="mt-12 pt-6 border-t border-light-border dark:border-dark-border">
              <div className="flex items-center gap-3 flex-wrap">
                <TagIcon className="w-4 h-4 text-accent flex-shrink-0" />
                {article.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/?search=${tag}`}
                    className="text-sm px-3 py-1 rounded-full border border-light-border dark:border-dark-border text-gray-600 dark:text-gray-400 hover:border-accent hover:text-accent transition-all duration-200"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Related Articles */}
        {related.length > 0 && (
          <div className="border-t border-light-border dark:border-dark-border bg-gray-50 dark:bg-dark-card/50 py-12">
            <div className="max-w-5xl mx-auto px-4 sm:px-6">
              <h2 className="section-heading mb-8">Related Stories</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {related.map((item) => (
                  <NewsCard key={item.id} news={item} />
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default NewsDetail;
