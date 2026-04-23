import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  SunIcon, MoonIcon, Bars3Icon, XMarkIcon,
  MagnifyingGlassIcon, BookOpenIcon,
} from '@heroicons/react/24/outline';
import { UserCircleIcon } from '@heroicons/react/24/solid';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import UserAuthModal from './UserAuthModal';

const categories = [
  "World",
  "Voice of space",
  "Space news",
  "Acadmic news",
  "Study Zone",
  "Abstract Papers",
];

const Navbar = () => {
  const { isDark, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const location = useLocation();
  const { user, isUserAuthenticated, logout } = useAuth();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [location]);

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  const isMagazineActive = location.pathname.startsWith('/magazine');

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? "shadow-lg" : ""} bg-offwhite dark:bg-dark-bg border-b border-light-border dark:border-dark-border`}
    >
      {/* ── Breaking news strip ─────────────────────────────────── */}
      <div className="bg-accent text-white text-xs py-1 px-4 text-center font-medium tracking-wide">
        Breaking: Stay informed with DailyNews — Your trusted editorial
        source
      </div>

      {/* ── Main navbar ─────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Top row: date · logo · actions */}
        <div className="flex items-center justify-between py-3 border-b border-light-border dark:border-dark-border">
          <span className="hidden md:block text-xs text-light-muted dark:text-dark-muted font-sans">
            {today}
          </span>

          {/* Logo */}
          <Link to="/" className="group flex flex-col items-center">
            <span className="font-serif text-3xl sm:text-4xl font-black tracking-tight text-gray-900 dark:text-white group-hover:text-accent transition-colors duration-200">
              अंतरिक्ष News
            </span>
            <span className="text-[10px] uppercase tracking-[0.3em] text-light-muted dark:text-dark-muted font-sans">
               Space information bureau
            </span>
          </Link>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            {/* Search */}
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-card transition-colors"
              aria-label="Search"
            >
              <MagnifyingGlassIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
            </button>

            {/* Magazine Mode button — desktop only */}
            <Link
              to="/magazines"
              className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all duration-200 border ${
                isMagazineActive
                  ? "bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900 dark:border-white"
                  : "border-light-border dark:border-dark-border text-gray-700 dark:text-gray-300 hover:border-gray-900 hover:text-gray-900 dark:hover:border-white dark:hover:text-white"
              }`}
              title="Explore Magazines"
            >
              <BookOpenIcon className="w-4 h-4" />
              <span>Magazines</span>
            </Link>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-card transition-colors"
              aria-label="Toggle theme"
            >
              {isDark ? (
                <SunIcon className="w-5 h-5 text-amber-400" />
              ) : (
                <MoonIcon className="w-5 h-5 text-gray-600" />
              )}
            </button>

            {/* User Auth */}
            {isUserAuthenticated ? (
              <div className="relative group ml-2">
                <button className="flex items-center gap-2 p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-dark-card transition-colors">
                  <UserCircleIcon className="w-7 h-7 text-primary" />
                  <span className="hidden md:block text-sm font-bold text-gray-700 dark:text-gray-300">
                    {user?.name?.split(' ')[0]}
                  </span>
                </button>
                <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-100 dark:border-slate-800 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                  <div className="p-3 border-b border-gray-100 dark:border-slate-800">
                    <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{user?.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.email}</p>
                    {user?.isPaid && (
                      <span className="inline-block mt-1 bg-green-500/10 text-green-600 text-[10px] font-bold px-2 py-0.5 rounded-md">PRO READER</span>
                    )}
                  </div>
                  <button onClick={logout} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors rounded-b-xl font-medium">
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="ml-2 bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-4 py-1.5 rounded-lg text-sm font-bold shadow-md hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors"
              >
                Login
              </button>
            )}

            {/* Mobile hamburger */}
            <button
              className="md:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-card transition-colors"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Menu"
            >
              {menuOpen ? (
                <XMarkIcon className="w-5 h-5" />
              ) : (
                <Bars3Icon className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* ── Search bar ──────────────────────────────────────────── */}
        {searchOpen && (
          <div className="py-3 border-b border-light-border dark:border-dark-border animate-slide-up">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                window.location.href = `/?search=${searchQuery}`;
              }}
            >
              <div className="relative max-w-2xl mx-auto">
                <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  autoFocus
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search articles, topics, authors..."
                  className="input-field pl-12"
                />
              </div>
            </form>
          </div>
        )}

        {/* ── Desktop category nav ─────────────────────────────────── */}
        <nav className="hidden md:flex items-center gap-1 py-2 overflow-x-auto">
          {categories.map((cat) => (
            <Link
              key={cat}
              to={`/?category=${cat}`}
              className="text-sm font-medium px-3 py-1.5 rounded-md whitespace-nowrap text-gray-700 dark:text-gray-300 hover:text-accent dark:hover:text-accent hover:bg-gray-100 dark:hover:bg-dark-card transition-all duration-200"
            >
              {cat}
            </Link>
          ))}

          {/* Separator + Magazine link in category bar */}
          <span className="text-light-border dark:text-dark-border mx-1 select-none">
            |
          </span>
          <Link
            to="/magazines"
            className={`flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-md whitespace-nowrap transition-all duration-200 ${
              isMagazineActive
                ? "text-accent"
                : "text-gray-700 dark:text-gray-300 hover:text-accent"
            }`}
          >
            <BookOpenIcon className="w-4 h-4" />
            Magazines
          </Link>
        </nav>

        {/* ── Mobile menu ─────────────────────────────────────────── */}
        {menuOpen && (
          <div className="md:hidden py-4 border-t border-light-border dark:border-dark-border animate-slide-up">
            {/* Magazine Mode — prominent in mobile */}
            <Link
              to="/magazines"
              className={`flex items-center gap-2 w-full px-4 py-3 mb-3 rounded-xl font-semibold text-sm transition-all duration-200 ${
                isMagazineActive
                  ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                  : "bg-gray-100 dark:bg-dark-card text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-dark-border"
              }`}
            >
              <BookOpenIcon className="w-5 h-5" />
              📖 Explore Magazines
            </Link>

            {/* Category grid */}
            <div className="grid grid-cols-2 gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat}
                  to={`/?category=${cat}`}
                  className="text-sm font-medium px-3 py-2 rounded-lg text-gray-700 dark:text-gray-300 hover:text-accent hover:bg-gray-100 dark:hover:bg-dark-card transition-all"
                >
                  {cat}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <UserAuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </header>
  );
};

export default Navbar;
