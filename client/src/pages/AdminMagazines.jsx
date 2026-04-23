import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CloudArrowUpIcon,
  TrashIcon,
  PencilSquareIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  PlusIcon,
  XMarkIcon,
  ArrowLeftIcon,
  ArrowTopRightOnSquareIcon
} from '@heroicons/react/24/outline';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';

const AdminMagazines = () => {
  const [magazines, setMagazines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingMag, setEditingMag] = useState(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    fetchMagazines();
  }, []);

  const fetchMagazines = async () => {
    try {
      const response = await api.get('/magazines');
      setMagazines(response.data);
    } catch (error) {
      toast.error('Failed to fetch magazines');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type !== 'application/pdf') {
      toast.error('Only PDF files are allowed');
      e.target.value = null;
      return;
    }
    setFile(selectedFile);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title) return toast.error('Title is required');
    if (!editingMag && !file) return toast.error('Please select a PDF file');

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    if (file) formData.append('pdf', file);

    setIsUploading(true);
    setUploadProgress(0);

    try {
      if (editingMag) {
        await api.put(`/magazines/${editingMag.id}`, {
          title,
          description
        });
        toast.success('Magazine updated successfully');
      } else {
        await api.post('/magazines/upload', formData, {
          onUploadProgress: (progressEvent) => {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percentCompleted);
          }
        });
        toast.success('Magazine uploaded successfully');
      }

      resetForm();
      fetchMagazines();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this magazine?')) return;

    try {
      await api.delete(`/magazines/${id}`);
      toast.success('Magazine deleted successfully');
      fetchMagazines();
    } catch (error) {
      toast.error('Failed to delete magazine');
    }
  };

  const openEditModal = (mag) => {
    setEditingMag(mag);
    setTitle(mag.title);
    setDescription(mag.description || '');
    setShowModal(true);
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setFile(null);
    setEditingMag(null);
    setShowModal(false);
    setUploadProgress(0);
  };

  return (
    <>
      <Navbar />
      <div className="p-6 md:p-10 bg-slate-50 dark:bg-slate-950 min-h-screen">
        <div className="max-w-6xl mx-auto">
          {/* Breadcrumbs/Back */}
          <button
            onClick={() => navigate('/magazines')}
            className="flex items-center gap-2 text-slate-500 hover:text-primary transition-colors text-sm font-bold uppercase tracking-widest mb-6"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            Back to Library
          </button>

          <div className="flex justify-between items-center mb-10">
            <div>
              <h1 className="text-3xl font-black text-slate-900 dark:text-white">Magazine Management</h1>
              <p className="text-slate-500">Upload and manage your digital editions</p>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="bg-primary hover:bg-primary/90 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-primary/25 transition-all active:scale-95"
            >
              <PlusIcon className="w-5 h-5" />
              New Magazine
            </button>
          </div>

          {/* Magazine Table/List */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">Title</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">Description</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">Date</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  [1, 2, 3].map(i => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-6 py-4"><div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/2"></div></td>
                      <td className="px-6 py-4"><div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-3/4"></div></td>
                      <td className="px-6 py-4"><div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/4"></div></td>
                      <td className="px-6 py-4"></td>
                    </tr>
                  ))
                ) : magazines.length > 0 ? (
                  magazines.map(mag => (
                    <tr key={mag.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">{mag.title}</td>
                      <td className="px-6 py-4 text-slate-500 line-clamp-1 max-w-xs">{mag.description || '-'}</td>
                      <td className="px-6 py-4 text-slate-400 text-sm">
                        {new Date(mag.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => window.open(`/magazine/${mag.id}`, '_blank')}
                            className="p-2 text-slate-400 hover:text-primary transition-colors"
                            title="View Live"
                          >
                            <ArrowTopRightOnSquareIcon className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => openEditModal(mag)}
                            className="p-2 text-slate-400 hover:text-primary transition-colors"
                            title="Edit Metadata"
                          >
                            <PencilSquareIcon className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => handleDelete(mag.id)}
                            className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                            title="Delete Edition"
                          >
                            <TrashIcon className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="px-6 py-12 text-center text-slate-500">
                      No magazines found. Start by uploading one!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Upload/Edit Modal */}
        <AnimatePresence>
          {showModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden"
              >
                <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                  <h2 className="text-xl font-bold dark:text-white">
                    {editingMag ? 'Edit Magazine' : 'Upload New Magazine'}
                  </h2>
                  <button onClick={resetForm} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                    <XMarkIcon className="w-6 h-6 dark:text-white" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Title</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:ring-2 focus:ring-primary/20 outline-none transition-all dark:text-white"
                      placeholder="Enter magazine title"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Description</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:ring-2 focus:ring-primary/20 outline-none transition-all dark:text-white h-24 resize-none"
                      placeholder="Brief description (optional)"
                    />
                  </div>

                  {!editingMag && (
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">PDF File</label>
                      <div className="relative border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-8 hover:border-primary transition-colors group">
                        <input
                          type="file"
                          accept=".pdf"
                          onChange={handleFileChange}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <div className="text-center">
                          <CloudArrowUpIcon className="w-12 h-12 text-slate-400 mx-auto mb-2 group-hover:text-primary transition-colors" />
                          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                            {file ? file.name : 'Click to upload or drag and drop'}
                          </p>
                          <p className="text-xs text-slate-400 mt-1">PDF files only (Max 50MB)</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {isUploading && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs font-bold text-slate-500">
                        <span>Uploading...</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${uploadProgress}%` }}
                          className="h-full bg-primary"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex gap-4 mt-8">
                    <button
                      type="button"
                      onClick={resetForm}
                      className="flex-1 px-6 py-3 rounded-xl font-bold border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isUploading}
                      className="flex-1 px-6 py-3 rounded-xl font-bold bg-primary text-white hover:bg-primary/90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {isUploading ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        editingMag ? 'Save Changes' : 'Upload Magazine'
                      )}
                    </button>
                  </div>
                </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
    </>
  );
};

export default AdminMagazines;
