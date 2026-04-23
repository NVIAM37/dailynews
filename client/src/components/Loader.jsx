const Loader = ({ size = 'md', className = '' }) => {
  const sizes = {
    sm: 'w-5 h-5 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
    xl: 'w-16 h-16 border-4',
  };

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div
        className={`${sizes[size]} rounded-full border-gray-200 dark:border-dark-border border-t-accent animate-spin`}
      />
    </div>
  );
};

export const PageLoader = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-offwhite dark:bg-dark-bg gap-4">
    <div className="font-serif text-4xl font-black text-gray-900 dark:text-white">DailyNews</div>
    <Loader size="lg" />
    <p className="text-sm text-light-muted dark:text-dark-muted animate-pulse-soft">Loading latest stories...</p>
  </div>
);

export const CardSkeleton = () => (
  <div className="news-card overflow-hidden">
    <div className="skeleton aspect-[16/10] w-full" />
    <div className="p-4 space-y-3">
      <div className="skeleton h-3 w-20 rounded" />
      <div className="skeleton h-5 w-full rounded" />
      <div className="skeleton h-5 w-4/5 rounded" />
      <div className="skeleton h-4 w-full rounded" />
      <div className="skeleton h-4 w-3/4 rounded" />
      <div className="flex justify-between mt-4 pt-3 border-t border-light-border dark:border-dark-border">
        <div className="skeleton h-4 w-24 rounded" />
        <div className="skeleton h-4 w-16 rounded" />
      </div>
    </div>
  </div>
);

export const HeroSkeleton = () => (
  <div className="grid lg:grid-cols-2 gap-8 items-center">
    <div className="skeleton aspect-[4/3] rounded-2xl" />
    <div className="space-y-4">
      <div className="skeleton h-4 w-24 rounded" />
      <div className="skeleton h-10 w-full rounded" />
      <div className="skeleton h-10 w-5/6 rounded" />
      <div className="skeleton h-10 w-4/6 rounded" />
      <div className="skeleton h-4 w-full rounded" />
      <div className="skeleton h-4 w-full rounded" />
      <div className="skeleton h-4 w-3/4 rounded" />
      <div className="skeleton h-12 w-40 rounded-lg" />
    </div>
  </div>
);

export default Loader;
