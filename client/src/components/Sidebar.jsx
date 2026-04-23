import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FireIcon, ArrowTrendingUpIcon, EnvelopeIcon } from '@heroicons/react/24/outline';
import api from '../api/axios';
import NewsCard from './NewsCard';

const Sidebar = () => {
  const [trending, setTrending] = useState([]);
  const [latest, setLatest] = useState([]);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSidebarData = async () => {
      try {
        const [trendingRes, latestRes] = await Promise.all([
          api.get('/news/trending'),
          api.get('/news?limit=2'),
        ]);
        setTrending(trendingRes.data);
        setLatest(latestRes.data.news || []);
      } catch (err) {
        console.error('Sidebar fetch failed:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSidebarData();
  }, []);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      setEmail('');
    }
  };

  return (
    <aside className="space-y-8">
      {/* Top Stories */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <FireIcon className="w-5 h-5 text-accent" />
          <h2 className="section-heading mb-0 border-0 pb-0 text-xl">Top Stories</h2>
        </div>
        <div className="h-0.5 bg-gradient-to-r from-accent to-transparent mb-4" />

        {loading ? (
          <div className="space-y-3">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="flex gap-3 p-3 animate-pulse">
                <div className="w-20 h-16 rounded-lg bg-gray-200 dark:bg-dark-border flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-gray-200 dark:bg-dark-border rounded w-1/3" />
                  <div className="h-4 bg-gray-200 dark:bg-dark-border rounded" />
                  <div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1">
            {trending.map((item, idx) => (
              <div key={item.id} className="flex items-start gap-3 group">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-accent/10 text-accent text-xs font-bold flex items-center justify-center mt-3 group-hover:bg-accent group-hover:text-white transition-colors duration-200">
                  {idx + 1}
                </span>
                <div className="flex-1">
                  <NewsCard news={item} variant="horizontal" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="h-px bg-light-border dark:bg-dark-border" />

      {/* Trending */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <ArrowTrendingUpIcon className="w-5 h-5 text-accent" />
          <h2 className="section-heading mb-0 border-0 pb-0 text-xl">Latest</h2>
        </div>
        <div className="h-0.5 bg-gradient-to-r from-accent to-transparent mb-4" />

        {loading ? (
          <div className="space-y-2">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="py-3 border-b border-light-border dark:border-dark-border animate-pulse space-y-2">
                <div className="h-3 bg-gray-200 dark:bg-dark-border rounded w-1/4" />
                <div className="h-4 bg-gray-200 dark:bg-dark-border rounded" />
                <div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-3/4" />
              </div>
            ))}
          </div>
        ) : (
          <div>
            {latest.map((item) => (
              <NewsCard key={item.id} news={item} variant="compact" />
            ))}
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="h-px bg-light-border dark:bg-dark-border" />

      {/* Newsletter
      <div className="bg-white dark:bg-dark-card rounded-xl p-5 shadow-card dark:shadow-card-dark border border-light-border dark:border-dark-border">
        <div className="flex items-center gap-2 mb-2">
          <EnvelopeIcon className="w-5 h-5 text-accent" />
          <h3 className="font-serif text-lg font-bold text-gray-900 dark:text-white">Newsletter</h3>
        </div>
        <p className="text-sm text-light-muted dark:text-dark-muted mb-4 leading-relaxed">
          Get the top stories of the day delivered straight to your inbox every morning.
        </p>

        {subscribed ? (
          <div className="text-center py-3">
            <div className="text-2xl mb-1">🎉</div>
            <p className="text-sm font-semibold text-accent">You're subscribed!</p>
            <p className="text-xs text-light-muted dark:text-dark-muted mt-1">Check your inbox for confirmation.</p>
          </div>
        ) : (
          <form onSubmit={handleSubscribe} className="space-y-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              required
              className="input-field text-sm"
            />
            <button type="submit" className="btn-primary w-full text-sm py-2.5 text-center">
              Subscribe Free
            </button>
          </form>
        )}
      </div> */}

      {/* Categories */}
      <div className="bg-white dark:bg-dark-card rounded-xl p-5 shadow-card dark:shadow-card-dark border border-light-border dark:border-dark-border">
        <h3 className="font-serif text-lg font-bold text-gray-900 dark:text-white mb-4">Browse Topics</h3>
        <div className="flex flex-wrap gap-2">
          {['World', 'Voice of space', 'Space news', 'Acadmic news', 'Study Zone', 'Abstract Papers'].map((cat) => (
            <Link
              key={cat}
              to={`/?category=${cat}`}
              className="text-xs font-semibold px-3 py-1.5 rounded-full border border-light-border dark:border-dark-border text-gray-600 dark:text-gray-400 hover:border-accent hover:text-accent dark:hover:border-accent dark:hover:text-accent transition-all duration-200"
            >
              {cat}
            </Link>
          ))}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
