import { Link } from 'react-router-dom';

const categories = ['World', 'Voice of space', 'Space news', 'Acadmic news', 'Study Zone', 'Abstract Papers'];

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 dark:bg-black text-gray-300 mt-16">
      {/* Top accent bar */}
      <div className="h-1 bg-gradient-to-r from-accent via-accent-light to-accent-dark" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link to="/" className="block mb-4">
              <span className="font-serif text-4xl font-black text-white hover:text-accent transition-colors duration-200">
                अंतरिक्ष News
              </span>
            </Link>
            <p className="text-sm text-gray-400 leading-relaxed max-w-sm">
              Delivering trusted, timely, and accurate news from around the world. Your premier destination for editorial excellence since day one.
            </p>
            <div className="flex gap-3 mt-5">
              {['Twitter', 'Facebook', 'Instagram', 'LinkedIn'].map((social) => (
                <button key={social} className="w-9 h-9 rounded-full bg-gray-800 hover:bg-accent text-gray-400 hover:text-white text-xs font-bold transition-all duration-200 flex items-center justify-center">
                  {social[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Sections */}
          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">Sections</h4>
            <ul className="space-y-2.5">
              {categories.slice(0, 5).map((cat) => (
                <li key={cat}>
                  <Link to={`/?category=${cat}`} className="text-sm text-gray-400 hover:text-accent transition-colors duration-200 hover:pl-1">
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* More */}
          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">More</h4>
            <ul className="space-y-2.5">
              {categories.slice(5).map((cat) => (
                <li key={cat}>
                  <Link to={`/?category=${cat}`} className="text-sm text-gray-400 hover:text-accent transition-colors duration-200 hover:pl-1">
                    {cat}
                  </Link>
                </li>
              ))}
              {/* <li>
                <Link to="/admin/login" className="text-sm text-gray-400 hover:text-accent transition-colors duration-200 hover:pl-1">
                  Admin
                </Link>
              </li> */}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-6 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-gray-500">
            © {year} अंतरिक्ष News
          </p>
          <div className="flex gap-6">
            {['Privacy Policy', 'Terms of Service', 'Contact Us'].map((item) => (
              <button key={item} className="text-xs text-gray-500 hover:text-accent transition-colors duration-200">
                {item}
              </button>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
