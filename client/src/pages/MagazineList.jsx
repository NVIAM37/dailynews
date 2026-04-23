import api from '../api/axios';
import MagazineCard from '../components/MagazineCard';
import { motion } from 'framer-motion';
import { BookOpenIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import UserAuthModal from '../components/UserAuthModal';
import PaymentModal from '../components/PaymentModal';

const MagazineList = () => {
  const [magazines, setMagazines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);

  const navigate = useNavigate();
  const { user, admin, isUserAuthenticated, checkUserStatus } = useAuth();
  
  // Verify token via query parameter returning from Cashfree payment
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const orderId = urlParams.get('order_id');
    const verify = urlParams.get('verify');
    
    if (orderId && verify) {
      const verifyPayment = async () => {
        try {
          // Tell user we are verifying
          await api.post('/payment/verify', { orderId });
          checkUserStatus(); // Refresh user cache to get isPaid = true
          // clean URL
          window.history.replaceState({}, document.title, "/magazines");
        } catch (err) {
          console.error("Payment verification failed", err);
        }
      };
      verifyPayment();
    }
  }, []);

  useEffect(() => {
    const fetchMagazines = async () => {
      try {
        const response = await api.get('/magazines');
        setMagazines(response.data);
      } catch (error) {
        console.error('Error fetching magazines:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMagazines();
  }, []);

  const filteredMagazines = magazines.filter(mag =>
    mag.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    mag.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleMagazineClick = (id) => {
    if (admin) {
      return navigate(`/magazine/${id}`);
    }
    if (!isUserAuthenticated) {
      return setAuthModalOpen(true);
    }
    if (user && !user.isPaid) {
      return setPaymentModalOpen(true);
    }
    navigate(`/magazine/${id}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-12 md:px-8 lg:px-12">
      {/* Header Section */}
      <div className="max-w-7xl mx-auto mb-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-center justify-between gap-6"
        >
          <div>
            <h1 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white flex items-center gap-4 mb-2">
              <BookOpenIcon className="w-10 h-10 text-primary" />
              Digital Library
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-lg">
              Explore our collection of interactive flipbook magazines
            </p>
          </div>

          <div className="relative max-w-md w-full">
            <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search magazines..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
            />
          </div>
        </motion.div>
      </div>

      {/* Content Section */}
      <div className="max-w-7xl mx-auto">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[3/4] bg-slate-200 dark:bg-slate-800 rounded-2xl mb-4"></div>
                <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-3/4 mb-2"></div>
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : filteredMagazines.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {filteredMagazines.map((mag, index) => (
              <motion.div
                key={mag.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 }}
              >
                <MagazineCard magazine={mag} onClick={() => handleMagazineClick(mag.id)} />
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-24">
            <div className="w-20 h-20 bg-slate-100 dark:bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-6">
              <BookOpenIcon className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No magazines found</h3>
            <p className="text-slate-500">Try adjusting your search or check back later</p>
          </div>
        )}
      </div>

      <UserAuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
      <PaymentModal isOpen={paymentModalOpen} onClose={() => setPaymentModalOpen(false)} />
    </div>
  );
};

export default MagazineList;
