import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AdjustmentsHorizontalIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExclamationTriangleIcon,
  BoltIcon,
  ClockIcon,
  NewspaperIcon,
} from '@heroicons/react/24/outline';
import Navbar from '../components/Navbar';
import HeroSection from '../components/HeroSection';
import NewsCard from '../components/NewsCard';
import Sidebar from '../components/Sidebar';
import Footer from '../components/Footer';
import { CardSkeleton } from '../components/Loader';
import api from '../api/axios';
import toast from 'react-hot-toast';

const CATEGORIES = ['All', 'World', 'Voice of space', 'Space news', 'Acadmic news', 'Study Zone', 'Abstract Papers'];

// ─── Reusable Section Header ──────────────────────────────────────────────────
const SectionHeader = ({ icon: Icon, title, count, countLabel = 'stories' }) => (
  <div className="flex items-center justify-between mb-6">
    <div className="flex items-center gap-2.5">
      <Icon className="w-5 h-5 text-accent flex-shrink-0" />
      <h2 className="font-serif text-2xl font-bold text-gray-900 dark:text-gray-100 border-b-2 border-accent pb-1">
        {title}
      </h2>
    </div>
    {count > 0 && (
      <span className="text-sm text-light-muted dark:text-dark-muted">
        {count} {countLabel}
      </span>
    )}
  </div>
);

// ─── Error / Empty States ─────────────────────────────────────────────────────
const ErrorState = ({ onRetry }) => (
  <div className="text-center py-16">
    <div className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center mx-auto mb-4">
      <ExclamationTriangleIcon className="w-8 h-8 text-red-400" />
    </div>
    <h3 className="font-serif text-xl font-bold text-gray-900 dark:text-white mb-2">Unable to Load News</h3>
    <p className="text-light-muted dark:text-dark-muted mb-4 text-sm">
      The backend server may be offline or unreachable.
    </p>
    <button onClick={onRetry} className="btn-primary text-sm px-5 py-2">
      Try Again
    </button>
  </div>
);

const EmptyState = ({ message, sub }) => (
  <div className="text-center py-14">
    <div className="text-5xl mb-3">📭</div>
    <h3 className="font-serif text-xl font-bold text-gray-900 dark:text-white mb-2">{message}</h3>
    {sub && <p className="text-light-muted dark:text-dark-muted text-sm">{sub}</p>}
  </div>
);

// ─── Home Page ────────────────────────────────────────────────────────────────
const Home = () => {
  const [searchParams] = useSearchParams();
  const categoryParam = searchParams.get('category') || 'All';
  const searchParam = searchParams.get('search') || '';

  // ── Latest news (last 24 hrs) ───────────────────────────────────────────
  const [latestNews, setLatestNews] = useState([]);
  const [latestLoading, setLatestLoading] = useState(true);
  const [latestError, setLatestError] = useState(false);

  // ── All/filtered news (Right Now) ──────────────────────────────────────
  const [news, setNews] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(false);
  const [page, setPage] = useState(1);
  const [activeCategory, setActiveCategory] = useState(categoryParam);

  // ── Fetch latest (24-hr) news ───────────────────────────────────────────
  const fetchLatest = useCallback(async () => {
    setLatestLoading(true);
    setLatestError(false);
    try {
      const res = await api.get('/news/latest', { params: { limit: 2 } });
      setLatestNews(res.data.news || []);
    } catch (err) {
      console.error('Failed to fetch latest news:', err);
      setLatestError(true);
    } finally {
      setLatestLoading(false);
    }
  }, []);

  // ── Fetch all/filtered news ─────────────────────────────────────────────
  const fetchNews = useCallback(async () => {
    setLoading(true);
    setApiError(false);
    try {
      const params = { page, limit: 9 };
      if (activeCategory !== 'All') params.category = activeCategory;
      if (searchParam) params.search = searchParam;
      const res = await api.get('/news', { params });
      setNews(res.data.news || []);
      setPagination(res.data.pagination || {});
    } catch (err) {
      console.error('Failed to fetch news:', err);
      setApiError(true);
      const isNetworkError = !err.response;
      toast.error(
        isNetworkError
          ? 'Cannot reach the server. Is the backend running?'
          : `API error: ${err.response?.data?.message || err.message}`,
        { id: 'api-error', duration: 5000 }
      );
    } finally {
      setLoading(false);
    }
  }, [page, activeCategory, searchParam]);

  // ── Effects ─────────────────────────────────────────────────────────────
  useEffect(() => {
    // Only fetch latest on the main feed (not on search/category filter)
    if (!searchParam && activeCategory === 'All') fetchLatest();
  }, [fetchLatest, searchParam, activeCategory]);

  useEffect(() => {
    fetchNews();
  }, [fetchNews]);

  useEffect(() => {
    setActiveCategory(categoryParam);
    setPage(1);
  }, [categoryParam]);

  // ── Derived flags ────────────────────────────────────────────────────────
  const isMainFeed = !searchParam && activeCategory === 'All';

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section — only on main feed */}
        {isMainFeed && <HeroSection />}

        {/* Search / Category header */}
        {(searchParam || activeCategory !== 'All') && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-4 animate-fade-in">
            <div className="flex items-center gap-3">
              <AdjustmentsHorizontalIcon className="w-5 h-5 text-accent" />
              <h2 className="font-serif text-2xl font-bold text-gray-900 dark:text-white">
                {searchParam ? `Search: "${searchParam}"` : `${activeCategory} News`}
              </h2>
              {pagination.total > 0 && (
                <span className="ml-auto text-sm text-light-muted dark:text-dark-muted">
                  {pagination.total} articles
                </span>
              )}
            </div>
            <div className="h-0.5 bg-gradient-to-r from-accent to-transparent mt-3" />
          </div>
        )}

        {/* Category Filter Tabs */}
        {!searchParam && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 overflow-x-auto">
            <div className="flex gap-2 py-3 min-w-max">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => { setActiveCategory(cat); setPage(1); }}
                  className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
                    activeCategory === cat
                      ? 'bg-accent text-white shadow-md'
                      : 'bg-white dark:bg-dark-card text-gray-600 dark:text-gray-400 border border-light-border dark:border-dark-border hover:border-accent hover:text-accent'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Main content grid ────────────────────────────────────────── */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
          <div className="grid lg:grid-cols-3 gap-10">

            {/* ── Left/Main column (2/3) ─────────────────────────────── */}
            <div className="lg:col-span-2 space-y-12">

              {/* ━━━ SECTION 1: LATEST NEWS (24-hr filter) ━━━━━━━━━━━━ */}
              {isMainFeed && (
                <section className="animate-slide-up">
                  <SectionHeader
                    icon={BoltIcon}
                    title=" Latest News"
                    count={latestNews.length}
                    countLabel="new"
                  />

                  {latestLoading ? (
                    <div className="grid sm:grid-cols-2 gap-6">
                      {[...Array(2)].map((_, i) => <CardSkeleton key={i} />)}
                    </div>
                  ) : latestError ? (
                    <ErrorState onRetry={fetchLatest} />
                  ) : latestNews.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center bg-gray-50 dark:bg-dark-card/50 rounded-2xl border border-dashed border-light-border dark:border-dark-border">
                      <ClockIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" />
                      <h3 className="font-serif text-lg font-semibold text-gray-900 dark:text-white">
                        No latest news available
                      </h3>
                      <p className="text-sm text-light-muted dark:text-dark-muted mt-1 max-w-xs">
                        No articles were published in the last 24 hours. Check back soon!
                      </p>
                    </div>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-6">
                      {latestNews.map((item) => (
                        <NewsCard key={item.id} news={item} showBadge={true} />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Divider between sections — only on main feed */}
              {isMainFeed && latestNews.length > 0 && (
                <div className="flex items-center gap-4">
                  <div className="flex-1 h-px bg-light-border dark:bg-dark-border" />
                  <span className="text-xs font-semibold text-light-muted dark:text-dark-muted uppercase tracking-widest px-2">
                    More Stories
                  </span>
                  <div className="flex-1 h-px bg-light-border dark:bg-dark-border" />
                </div>
              )}

              {/* ━━━ SECTION 2: RIGHT NOW (all news / search results) ━━ */}
              <section className="animate-slide-up">
                <SectionHeader
                  icon={NewspaperIcon}
                  title={
                    !isMainFeed
                      ? (searchParam ? `Results for "${searchParam}"` : `${activeCategory} News`)
                      : ' Right Now'
                  }
                  count={pagination.total}
                />

                {loading ? (
                  <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
                    {[...Array(6)].map((_, i) => <CardSkeleton key={i} />)}
                  </div>
                ) : apiError ? (
                  <ErrorState onRetry={fetchNews} />
                ) : news.length === 0 ? (
                  <EmptyState
                    message={searchParam ? 'No results found' : 'No articles yet'}
                    sub={
                      searchParam
                        ? `Nothing matched "${searchParam}". Try a different term.`
                        : 'No articles in this category. Check back later.'
                    }
                  />
                ) : (
                  <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
                    {news.map((item) => (
                      <NewsCard key={item.id} news={item} />
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {!loading && pagination.pages > 1 && (
                  <div className="flex items-center justify-center gap-3 mt-10">
                    <button
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg border border-light-border dark:border-dark-border text-gray-600 dark:text-gray-400 hover:border-accent hover:text-accent disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
                    >
                      <ChevronLeftIcon className="w-4 h-4" /> Previous
                    </button>

                    <div className="flex items-center gap-1">
                      {[...Array(pagination.pages)].map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setPage(i + 1)}
                          className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all duration-200 ${
                            page === i + 1
                              ? 'bg-accent text-white'
                              : 'border border-light-border dark:border-dark-border text-gray-600 dark:text-gray-400 hover:border-accent hover:text-accent'
                          }`}
                        >
                          {i + 1}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                      disabled={page === pagination.pages}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg border border-light-border dark:border-dark-border text-gray-600 dark:text-gray-400 hover:border-accent hover:text-accent disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
                    >
                      Next <ChevronRightIcon className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </section>
            </div>

            {/* ── Sidebar (1/3) ─────────────────────────────────────── */}
            <div className="lg:col-span-1">
              <div className="sticky top-24">
                <Sidebar />
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Home;
