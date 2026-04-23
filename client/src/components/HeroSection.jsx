import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowRightIcon, ClockIcon } from '@heroicons/react/24/outline';
import api from '../api/axios';
import { HeroSkeleton } from './Loader';

const HeroSection = () => {
  const [featured, setFeatured] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const res = await api.get('/news/featured');
        setFeatured(res.data);
      } catch (err) {
        console.error('Failed to fetch featured news:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, []);

  if (loading) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <HeroSkeleton />
      </section>
    );
  }

  if (!featured) return null;

  const formattedDate = featured.createdAt
    ? format(new Date(featured.createdAt), 'MMMM d, yyyy')
    : '';

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 animate-fade-in">
      {/* Section label */}
      <div className="flex items-center gap-3 mb-6">
        <div className="h-px flex-1 bg-light-border dark:bg-dark-border" />
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent px-3">Top Story</span>
        <div className="h-px flex-1 bg-light-border dark:bg-dark-border" />
      </div>

      <Link to={`/news/${featured.id}`} className="block group">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          {/* Image */}
          <div className="relative rounded-2xl overflow-hidden shadow-2xl aspect-[4/3] lg:aspect-auto lg:h-[480px] bg-gray-200 dark:bg-dark-card">
            <img
              src={featured.imageUrl}
              alt={featured.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
            {/* Overlay gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
            {/* Category badge on image */}
            <div className="absolute bottom-4 left-4">
              <span className="category-badge text-sm px-3 py-1.5">{featured.category}</span>
            </div>
          </div>

          {/* Content */}
          <div className="flex flex-col justify-center space-y-5">
            <div className="flex items-center gap-3 text-sm text-light-muted dark:text-dark-muted">
              <ClockIcon className="w-4 h-4 text-accent" />
              <span>{formattedDate}</span>
              <span>·</span>
              <span className="font-medium">{featured.author || 'DailyNews Staff'}</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl xl:text-5xl font-black leading-[1.15] text-gray-900 dark:text-white group-hover:text-accent transition-colors duration-300 text-balance">
              {featured.title}
            </h1>

            <p className="text-base sm:text-lg text-gray-600 dark:text-gray-400 leading-relaxed line-clamp-3">
              {featured.description}
            </p>

            {/* Tags */}
            {featured.tags?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {featured.tags.slice(0, 4).map((tag) => (
                  <span key={tag} className="text-xs px-2.5 py-1 rounded-full border border-light-border dark:border-dark-border text-light-muted dark:text-dark-muted hover:border-accent hover:text-accent transition-colors duration-200 cursor-pointer">
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="pt-2">
              <span className="inline-flex items-center gap-2 btn-primary group/btn">
                Read Full Story
                <ArrowRightIcon className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform duration-200" />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </section>
  );
};

export default HeroSection;
