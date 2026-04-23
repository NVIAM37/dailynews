import { Link } from 'react-router-dom';
import { format, formatDistanceToNow, isWithinInterval, subHours } from 'date-fns';

// Returns true if the article was published within the last 24 hours
const isRecent = (createdAt) => {
  if (!createdAt) return false;
  return isWithinInterval(new Date(createdAt), {
    start: subHours(new Date(), 24),
    end: new Date(),
  });
};

const NewsCard = ({ news, variant = 'default', showBadge = false }) => {
  if (!news) return null;

  const createdDate = news.createdAt ? new Date(news.createdAt) : null;
  const formattedDate = createdDate ? format(createdDate, 'MMM d, yyyy') : '';
  const timeAgo = createdDate ? formatDistanceToNow(createdDate, { addSuffix: true }) : '';
  const recent = showBadge && isRecent(news.createdAt);

  if (variant === 'horizontal') {
    return (
      <Link to={`/news/${news.id}`} className="block group">
        <div className="sidebar-item">
          <div className="flex-shrink-0 w-20 h-16 rounded-lg overflow-hidden bg-gray-200 dark:bg-dark-border">
            <img
              src={news.imageUrl}
              alt={news.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-accent">{news.category}</span>
            <h4 className="font-serif text-sm font-semibold text-gray-900 dark:text-gray-100 line-clamp-2 leading-snug group-hover:text-accent transition-colors duration-200 mt-0.5">
              {news.title}
            </h4>
            <span className="text-[11px] text-light-muted dark:text-dark-muted mt-1 block">{formattedDate}</span>
          </div>
        </div>
      </Link>
    );
  }

  if (variant === 'compact') {
    return (
      <Link to={`/news/${news.id}`} className="block group">
        <div className="flex gap-3 py-3 border-b border-light-border dark:border-dark-border last:border-0">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="category-badge text-[10px]">{news.category}</span>
              {recent && (
                <span className="inline-flex items-center gap-1 bg-green-500 text-white text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full animate-pulse">
                  ● New
                </span>
              )}
            </div>
            <h4 className="font-serif text-base font-semibold text-gray-900 dark:text-gray-100 line-clamp-2 mt-1.5 group-hover:text-accent transition-colors duration-200">
              {news.title}
            </h4>
            <span className="text-xs text-light-muted dark:text-dark-muted mt-1 block">{formattedDate}</span>
          </div>
          <div className="flex-shrink-0 w-24 h-20 rounded-lg overflow-hidden bg-gray-200 dark:bg-dark-border">
            <img
              src={news.imageUrl}
              alt={news.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          </div>
        </div>
      </Link>
    );
  }

  // Default card variant
  return (
    <Link to={`/news/${news.id}`} className="block group">
      <article className="news-card h-full flex flex-col">
        {/* Image */}
        <div className="relative overflow-hidden aspect-[16/10] bg-gray-200 dark:bg-dark-border">
          <img
            src={news.imageUrl}
            alt={news.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />

          {/* Category badge */}
          <div className="absolute top-3 left-3">
            <span className="category-badge">{news.category}</span>
          </div>

          {/* Top-right badges (stacked) */}
          <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5">
            {recent && (
              <span className="inline-flex items-center gap-1 bg-green-500 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm shadow">
                🟢 Latest
              </span>
            )}
            {news.isFeatured && (
              <span className="bg-yellow-500 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-sm">
                ⭐ Featured
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-col flex-1 p-4">
          <h3 className="font-serif text-lg font-bold text-gray-900 dark:text-gray-100 line-clamp-2 leading-snug group-hover:text-accent transition-colors duration-200 mb-2">
            {news.title}
          </h3>
          <p className="text-sm text-light-muted dark:text-dark-muted line-clamp-2 leading-relaxed flex-1">
            {news.description}
          </p>

          {/* Footer */}
          <div className="flex items-center justify-between mt-4 pt-3 border-t border-light-border dark:border-dark-border">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-accent flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {news.author?.[0]?.toUpperCase() || 'D'}
              </div>
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400 truncate max-w-[100px]">
                {news.author || 'DailyNews Staff'}
              </span>
            </div>
            <span className="text-xs text-light-muted dark:text-dark-muted" title={formattedDate}>
              {timeAgo}
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
};

export default NewsCard;
