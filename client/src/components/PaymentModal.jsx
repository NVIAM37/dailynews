import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { XMarkIcon, CreditCardIcon } from '@heroicons/react/24/outline';
import api from '../api/axios';
import { load } from '@cashfreepayments/cashfree-js';
import toast from 'react-hot-toast';

const PaymentModal = ({ isOpen, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [cashfree, setCashfree] = useState(null);

  useEffect(() => {
    const initCashfree = async () => {
      try {
        const cf = await load({ mode: 'sandbox' });
        setCashfree(cf);
      } catch (err) {
        console.error("Cashfree init err", err);
      }
    };
    initCashfree();
  }, []);

  if (!isOpen) return null;

  const handlePayment = async () => {
    if (!cashfree) return toast.error('Payment gateway initializing...');
    setLoading(true);
    try {
      const res = await api.post('/payment/create-order');
      const checkoutOptions = {
        paymentSessionId: res.data.payment_session_id,
        returnUrl: res.data.order_meta.return_url,
      };
      
      cashfree.checkout(checkoutOptions);
    } catch (err) {
      toast.error('Failed to initiate payment.');
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden relative"
        >
          <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800">
            <h2 className="text-xl font-black dark:text-white flex items-center gap-2">
              <CreditCardIcon className="w-6 h-6 text-primary" />
              Unlock All Magazines
            </h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors duration-200">
              <XMarkIcon className="w-5 h-5 dark:text-gray-300" />
            </button>
          </div>

          <div className="p-8 text-center">
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">₹99 One-Time Access</h3>
            <p className="text-slate-500 dark:text-slate-400 mb-8 text-sm">
              Pay once and get lifetime access to read all digital magazines in our library.
            </p>

            <button
              onClick={handlePayment}
              disabled={loading}
              className="w-full py-4 bg-[#FF6B4A] hover:bg-[#FF6B4A]/90 text-white rounded-xl font-bold transition-all disabled:opacity-50 shadow-lg shadow-[#FF6B4A]/30 flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                'Pay Now securely via Cashfree'
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default PaymentModal;
