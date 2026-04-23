import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PlusIcon, PencilSquareIcon, TrashIcon, XMarkIcon,
  PhotoIcon, ArrowRightOnRectangleIcon, NewspaperIcon,
  StarIcon, CalendarIcon, EyeIcon, CheckIcon, ChevronDownIcon,
  ArrowUpIcon, ArrowDownIcon, DocumentTextIcon, Squares2X2Icon,
  BookOpenIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const CATEGORIES = ['World', 'Voice of space', 'Space news', 'Acadmic news', 'Study Zone', 'Abstract Papers'];
const TAG_OPTIONS = ['World', 'Voice of space', 'Space news', 'Acadmic news', 'Study Zone', 'Abstract Papers', 'exclusive', 'breaking', 'analysis', 'opinion'];

const emptyForm = {
  title: '', description: '', content: '', author: '',
  category: 'World', tags: [], isFeatured: false, image: null, imagePreview: '',
  contentBlocks: [],
};

const makeTextBlock  = () => ({ id: `${Date.now()}-${Math.random()}`, type: 'text',  text: '', imageFile: null, imagePreview: '', imageUrl: '', imagePublicId: '' });
const makeImageBlock = () => ({ id: `${Date.now()}-${Math.random()}`, type: 'image', text: '', imageFile: null, imagePreview: '', imageUrl: '', imagePublicId: '' });

// ─── RichTextEditor ────────────────────────────────────────────────────────────
// Lightweight contentEditable editor — React 19 compatible, no external deps.
const RichTextEditor = ({ value, onChange, placeholder = 'Write your content here…', minHeight = 140 }) => {
  const editorRef = useRef(null);
  const isInternalChange = useRef(false);

  // Sync external value → DOM only on mount / when value becomes empty
  useEffect(() => {
    if (!editorRef.current) return;
    if (value === '' && editorRef.current.innerHTML !== '') {
      editorRef.current.innerHTML = '';
    } else if (!editorRef.current.innerHTML && value) {
      editorRef.current.innerHTML = value;
    }
  }, [value]);

  const execCmd = (cmd, val = null) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, val);
    // Fire onChange after execCommand updates the DOM
    setTimeout(() => {
      if (editorRef.current) onChange(editorRef.current.innerHTML);
    }, 0);
  };

  const handleInput = () => {
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  };

  const toolbarBtn = (label, cmd, val) => (
    <button
      type="button"
      title={label}
      onMouseDown={(e) => { e.preventDefault(); execCmd(cmd, val); }}
      className="px-2.5 py-1.5 rounded text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-dark-border hover:text-gray-900 dark:hover:text-white transition-colors select-none"
    >
      {label}
    </button>
  );

  return (
    <div className="border border-light-border dark:border-dark-border rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-accent focus-within:border-transparent transition-all">
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-light-border dark:border-dark-border bg-gray-50 dark:bg-dark-border/40 flex-wrap">
        {toolbarBtn('B', 'bold')}
        {toolbarBtn('I', 'italic')}
        {toolbarBtn('U', 'underline')}
        <div className="w-px h-4 bg-gray-300 dark:bg-dark-border mx-1" />
        {toolbarBtn('H1', 'formatBlock', 'h1')}
        {toolbarBtn('H2', 'formatBlock', 'h2')}
        {toolbarBtn('H3', 'formatBlock', 'h3')}
        <div className="w-px h-4 bg-gray-300 dark:bg-dark-border mx-1" />
        {toolbarBtn('• List', 'insertUnorderedList')}
        {toolbarBtn('1. List', 'insertOrderedList')}
        <div className="w-px h-4 bg-gray-300 dark:bg-dark-border mx-1" />
        <button
          type="button"
          title="Clear formatting"
          onMouseDown={(e) => { e.preventDefault(); execCmd('removeFormat'); }}
          className="px-2.5 py-1.5 rounded text-xs text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors select-none"
        >
          ✕ Clear
        </button>
      </div>

      {/* Editable area */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        data-placeholder={placeholder}
        style={{ minHeight }}
        className="px-4 py-3 text-gray-900 dark:text-gray-100 bg-white dark:bg-dark-card outline-none leading-relaxed
          prose prose-sm dark:prose-invert max-w-none
          empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400 dark:empty:before:text-gray-500 empty:before:pointer-events-none"
      />
    </div>
  );
};

// ─── TagSelector ───────────────────────────────────────────────────────────────
const TagSelector = ({ selectedTags, onChange }) => {
  const [open, setOpen] = useState(false);
  const dropRef = useRef();

  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const toggleTag = (tag) =>
    onChange(selectedTags.includes(tag) ? selectedTags.filter((t) => t !== tag) : [...selectedTags, tag]);

  return (
    <div ref={dropRef} className="relative">
      <div
        onClick={() => setOpen((o) => !o)}
        className="input-field min-h-[46px] flex flex-wrap items-center gap-1.5 cursor-pointer"
      >
        {selectedTags.length === 0 ? (
          <span className="text-gray-400 dark:text-gray-500 text-sm select-none">Select tags…</span>
        ) : (
          selectedTags.map((tag) => (
            <span key={tag} className="inline-flex items-center gap-1 bg-accent/10 text-accent text-xs font-semibold px-2.5 py-1 rounded-full border border-accent/20">
              {tag}
              <button type="button" onClick={(e) => { e.stopPropagation(); onChange(selectedTags.filter((t) => t !== tag)); }} className="hover:text-red-500 transition-colors">
                <XMarkIcon className="w-3 h-3" />
              </button>
            </span>
          ))
        )}
        <ChevronDownIcon className={`w-4 h-4 text-gray-400 ml-auto flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </div>

      {open && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1.5 bg-white dark:bg-dark-card border border-light-border dark:border-dark-border rounded-xl shadow-2xl overflow-hidden">
          <div className="p-2 grid grid-cols-2 gap-1 max-h-52 overflow-y-auto">
            {TAG_OPTIONS.map((tag) => {
              const sel = selectedTags.includes(tag);
              return (
                <button
                  key={tag} type="button" onClick={() => toggleTag(tag)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium text-left transition-all ${sel ? 'bg-accent text-white' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-dark-border'}`}
                >
                  {tag}
                  {sel && <CheckIcon className="w-3.5 h-3.5 flex-shrink-0" />}
                </button>
              );
            })}
          </div>
          <div className="border-t border-light-border dark:border-dark-border px-3 py-2 flex items-center justify-between">
            <span className="text-xs text-light-muted dark:text-dark-muted">{selectedTags.length} selected</span>
            {selectedTags.length > 0 && (
              <button type="button" onClick={() => onChange([])} className="text-xs text-red-400 hover:text-red-600 font-medium">Clear all</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ─── BlockEditor ───────────────────────────────────────────────────────────────
const BlockEditor = ({ block, index, total, onChange, onRemove, onMoveUp, onMoveDown }) => {
  const imgRef = useRef();

  const pickImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    onChange({ ...block, imageFile: file, imagePreview: URL.createObjectURL(file), imageUrl: '__new__' });
  };

  const clearImage = (e) => {
    e.stopPropagation();
    onChange({ ...block, imageFile: null, imagePreview: '', imageUrl: '', imagePublicId: '' });
  };

  return (
    <div className="border border-light-border dark:border-dark-border rounded-xl overflow-hidden bg-white dark:bg-dark-card shadow-sm">
      {/* Block header bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-50 dark:bg-dark-border/40 border-b border-light-border dark:border-dark-border">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${block.type === 'text' ? 'bg-blue-500' : 'bg-emerald-500'}`} />
          <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            {index + 1}. {block.type === 'text' ? '📝 Text Block' : '🖼️ Image Block'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={(e) => { e.preventDefault(); onMoveUp(); }} disabled={index === 0}
            className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-dark-border text-gray-400 disabled:opacity-30 transition-colors"
            title="Move up">
            <ArrowUpIcon className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={(e) => { e.preventDefault(); onMoveDown(); }} disabled={index === total - 1}
            className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-dark-border text-gray-400 disabled:opacity-30 transition-colors"
            title="Move down">
            <ArrowDownIcon className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={(e) => { e.preventDefault(); onRemove(); }}
            className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-500/10 text-gray-400 hover:text-red-500 transition-colors ml-1"
            title="Remove block">
            <TrashIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Block body */}
      <div className="p-4 space-y-3">
        {/* TEXT block → rich editor */}
        {block.type === 'text' && (
          <RichTextEditor
            value={block.text}
            onChange={(html) => onChange({ ...block, text: html })}
            placeholder="Write your content here… (supports Bold, Italic, Headings)"
            minHeight={150}
          />
        )}

        {/* IMAGE block → file picker + optional caption */}
        {block.type === 'image' && (
          <>
            {/* Hidden file input */}
            <input
              ref={imgRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={pickImage}
            />

            {/* Upload area */}
            <div
              onClick={(e) => { e.preventDefault(); imgRef.current.click(); }}
              className="border-2 border-dashed border-light-border dark:border-dark-border rounded-xl cursor-pointer hover:border-accent hover:bg-accent/5 transition-all duration-200 group"
            >
              {(block.imagePreview || block.imageUrl) && block.imageUrl !== '__removed__' ? (
                <div className="relative">
                  <img
                    src={block.imagePreview || block.imageUrl}
                    alt="block preview"
                    className="w-full h-48 object-cover rounded-xl"
                  />
                  <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/40 opacity-0 group-hover:opacity-100 rounded-xl transition-opacity">
                    <span className="text-white text-sm font-medium">Click to replace</span>
                  </div>
                  {/* Remove image ×  */}
                  <button
                    type="button"
                    onClick={clearImage}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors shadow z-10"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 py-8 text-gray-400">
                  <PhotoIcon className="w-10 h-10" />
                  <p className="text-sm font-medium">Click to upload block image</p>
                  <p className="text-xs">JPG, PNG, WebP · Max 10 MB</p>
                </div>
              )}
            </div>

            {/* Optional caption / text for image block */}
            <RichTextEditor
              value={block.text}
              onChange={(html) => onChange({ ...block, text: html })}
              placeholder="Optional caption or companion text…"
              minHeight={80}
            />
          </>
        )}
      </div>
    </div>
  );
};

// ─── AdminDashboard ────────────────────────────────────────────────────────────
const AdminDashboard = () => {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef();

  const [news, setNews] = useState([]);
  const [stats, setStats] = useState({ total: 0, featured: 0, today: 0 });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [searchQ, setSearchQ] = useState('');

  // ── Data fetching ──────────────────────────────────────────────────────────
  const fetchData = async () => {
    setLoading(true);
    try {
      const [newsRes, statsRes] = await Promise.all([
        api.get('/news?limit=50'),
        api.get('/news/admin/stats'),
      ]);
      setNews(newsRes.data.news || []);
      setStats(statsRes.data);
    } catch (err) {
      const isNet = !err.response;
      toast.error(isNet
        ? 'Cannot reach server. Is the backend running?'
        : `Failed to load dashboard: ${err.response?.data?.message || err.message}`
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ── Modal helpers ──────────────────────────────────────────────────────────
  const openCreate = () => { setForm(emptyForm); setEditId(null); setModalOpen(true); };

  const openEdit = (item) => {
    const blocks = Array.isArray(item.contentBlocks)
      ? item.contentBlocks.map((b) => ({
          id: `${Date.now()}-${Math.random()}`,
          type: b.type || 'text',
          text: b.text || '',
          imageFile: null,
          imagePreview: b.imageUrl || '',
          imageUrl: b.imageUrl || '',
          imagePublicId: b.imagePublicId || '',
        }))
      : [];

    setForm({
      title: item.title,
      description: item.description,
      content: item.content || '',
      author: item.author,
      category: item.category,
      tags: Array.isArray(item.tags) ? item.tags : [],
      isFeatured: item.isFeatured,
      image: null,
      imagePreview: item.imageUrl,
      contentBlocks: blocks,
    });
    setEditId(item.id);
    setModalOpen(true);
  };

  const closeModal = () => setModalOpen(false);

  // ── Banner image ──────────────────────────────────────────────────────────
  const handleBannerChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setForm((f) => ({ ...f, image: file, imagePreview: URL.createObjectURL(file) }));
  };

  // ── Block management ───────────────────────────────────────────────────────
  const addBlock = (type) => {
    const block = type === 'text' ? makeTextBlock() : makeImageBlock();
    setForm((f) => ({ ...f, contentBlocks: [...f.contentBlocks, block] }));
  };

  const updateBlock = useCallback((id, updated) => {
    setForm((f) => ({
      ...f,
      contentBlocks: f.contentBlocks.map((b) => (b.id === id ? { ...updated, id } : b)),
    }));
  }, []);

  const removeBlock = useCallback((id) => {
    setForm((f) => ({ ...f, contentBlocks: f.contentBlocks.filter((b) => b.id !== id) }));
  }, []);

  const moveBlock = useCallback((index, dir) => {
    setForm((f) => {
      const arr = [...f.contentBlocks];
      const to = index + dir;
      if (to < 0 || to >= arr.length) return f;
      [arr[index], arr[to]] = [arr[to], arr[index]];
      return { ...f, contentBlocks: arr };
    });
  }, []);

  // ── Publish / Update ────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!editId && !form.image) { toast.error('Please upload a banner image'); return; }
    setUploading(true);

    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('content', form.content);
      fd.append('author', form.author || 'DailyNews Staff');
      fd.append('category', form.category);
      fd.append('tags', JSON.stringify(form.tags));
      fd.append('isFeatured', String(form.isFeatured));
      if (form.image) fd.append('image', form.image);

      // Serialise blocks (exclude non-serialisable File objects)
      const serialised = form.contentBlocks.map((b) => ({
        type: b.type,
        text: b.text || '',
        imageUrl: b.imageFile ? '__new__' : (b.imageUrl || ''),
        imagePublicId: b.imagePublicId || '',
      }));
      fd.append('contentBlocks', JSON.stringify(serialised));

      // Append block image files IN ORDER (backend maps by sequential index)
      form.contentBlocks.forEach((b) => {
        if (b.imageFile) fd.append('blockImages', b.imageFile);
      });

      if (editId) {
        await api.put(`/news/${editId}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Article updated!');
      } else {
        await api.post('/news', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Article published!');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save article');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/news/${id}`);
      toast.success('Article deleted');
      setDeleteConfirm(null);
      fetchData();
    } catch {
      toast.error('Failed to delete article');
    }
  };

  const handleLogout = () => { logout(); navigate('/admin/login'); };

  const filtered = news.filter((n) =>
    n.title.toLowerCase().includes(searchQ.toLowerCase()) ||
    n.category.toLowerCase().includes(searchQ.toLowerCase())
  );

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-dark-bg">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <header className="bg-white dark:bg-dark-card border-b border-light-border dark:border-dark-border sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <NewspaperIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-serif text-lg font-bold text-gray-900 dark:text-white">DailyNews</span>
              <span className="text-xs text-light-muted dark:text-dark-muted ml-2 hidden sm:inline">Admin Dashboard</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:block text-sm text-gray-600 dark:text-gray-400">👋 {admin?.username}</span>
            <a href="/" target="_blank" rel="noreferrer" className="text-sm px-3 py-1.5 rounded-lg border border-light-border dark:border-dark-border text-gray-600 dark:text-gray-400 hover:border-accent hover:text-accent transition-all">
              View Site
            </a>
            <button
              onClick={() => navigate('/admin/magazines')}
              className="flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg border border-light-border dark:border-dark-border text-gray-600 dark:text-gray-400 hover:border-blue-500 hover:text-blue-500 transition-all font-medium"
            >
              <BookOpenIcon className="w-4 h-4" /> Magazines
            </button>
            <button type="button" onClick={handleLogout} className="flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg text-gray-600 dark:text-gray-400 hover:text-accent transition-colors">
              <ArrowRightOnRectangleIcon className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

        {/* ── Stats cards ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
          {[
            { label: 'Total Articles', value: stats.total,    icon: NewspaperIcon, color: 'bg-accent/10 text-accent' },
            { label: 'Featured',        value: stats.featured, icon: StarIcon,       color: 'bg-yellow-500/10 text-yellow-600' },
            { label: "Today's Posts",   value: stats.today,    icon: CalendarIcon,   color: 'bg-green-500/10 text-green-600' },
          ].map((s) => (
            <div key={s.label} className="bg-white dark:bg-dark-card rounded-xl p-5 shadow-card dark:shadow-card-dark border border-light-border dark:border-dark-border flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl ${s.color} flex items-center justify-center flex-shrink-0`}>
                <s.icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xl font-bold font-serif text-gray-900 dark:text-white">{s.value}</p>
                <p className="text-sm text-light-muted dark:text-dark-muted">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Articles table ───────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-dark-card rounded-xl shadow-card dark:shadow-card-dark border border-light-border dark:border-dark-border overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 border-b border-light-border dark:border-dark-border">
            <h2 className="font-serif text-xl font-bold text-gray-900 dark:text-white">All Articles</h2>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <input type="text" value={searchQ} onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search articles…" className="input-field text-sm py-2 w-full sm:w-64" />
              <button type="button" onClick={openCreate} className="btn-primary flex items-center gap-2 whitespace-nowrap py-2">
                <PlusIcon className="w-4 h-4" /> New Article
              </button>
            </div>
          </div>

          {loading ? (
            <div className="p-8 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex gap-4 animate-pulse">
                  <div className="w-16 h-12 rounded-lg bg-gray-200 dark:bg-dark-border flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 dark:bg-dark-border rounded w-3/4" />
                    <div className="h-3 bg-gray-200 dark:bg-dark-border rounded w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <NewspaperIcon className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
              <p className="font-serif text-lg font-semibold text-gray-900 dark:text-white">
                {searchQ ? 'No matching articles' : 'No articles yet'}
              </p>
              <p className="text-sm text-light-muted dark:text-dark-muted mt-1">
                {searchQ ? `No results for "${searchQ}"` : 'Click "New Article" to get started'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-dark-border/50">
                  <tr>
                    {['Article', 'Category', 'Blocks', 'Status', 'Views', 'Date', 'Actions'].map((h) => (
                      <th key={h} className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-light-muted dark:text-dark-muted">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-border dark:divide-dark-border">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-dark-border/30 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <img src={item.imageUrl} alt="" className="w-14 h-10 rounded-lg object-cover flex-shrink-0" />
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900 dark:text-white text-sm line-clamp-1">{item.title}</p>
                            <p className="text-xs text-light-muted dark:text-dark-muted truncate max-w-[200px]">{item.author}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4"><span className="category-badge text-[10px]">{item.category}</span></td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-dark-border px-2 py-0.5 rounded-full">
                          <Squares2X2Icon className="w-3 h-3" /> {item.contentBlocks?.length || 0}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {item.isFeatured ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-yellow-600 bg-yellow-50 dark:bg-yellow-500/10 px-2 py-1 rounded-full">
                            <StarIcon className="w-3 h-3" /> Featured
                          </span>
                        ) : (
                          <span className="text-xs text-light-muted dark:text-dark-muted">Published</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className="flex items-center gap-1 text-sm text-light-muted dark:text-dark-muted">
                          <EyeIcon className="w-3.5 h-3.5" /> {item.views || 0}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-light-muted dark:text-dark-muted whitespace-nowrap">
                        {format(new Date(item.createdAt), 'MMM d, yyyy')}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button type="button" onClick={() => openEdit(item)} className="p-2 rounded-lg hover:bg-accent/10 text-gray-500 hover:text-accent transition-all" title="Edit">
                            <PencilSquareIcon className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => setDeleteConfirm(item)} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-gray-500 hover:text-red-500 transition-all" title="Delete">
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════════
          CREATE / EDIT MODAL
      ════════════════════════════════════════════════════════════════════ */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm overflow-y-auto"
          onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
        >
          <div className="flex items-start justify-center min-h-full py-8 px-4">
            <div className="bg-white dark:bg-dark-card rounded-2xl shadow-2xl w-full max-w-3xl border border-light-border dark:border-dark-border">

              {/* Modal header */}
              <div className="flex items-center justify-between p-6 border-b border-light-border dark:border-dark-border sticky top-0 bg-white dark:bg-dark-card z-10 rounded-t-2xl">
                <h3 className="font-serif text-xl font-bold text-gray-900 dark:text-white">
                  {editId ? '✏️ Edit Article' : '📝 New Article'}
                </h3>
                <button type="button" onClick={closeModal} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-border text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors">
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>

              {/* ─── Form ─────────────────────────────────────────────────── */}
              <form onSubmit={handleSubmit} className="p-6 space-y-6">

                {/* Title */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Title *</label>
                  <input type="text" required value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Enter article title…" className="input-field" />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Short Description *</label>
                  <textarea required rows={2} value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Brief summary shown in cards…" maxLength={1000}
                    className="input-field resize-none" />
                  <p className="text-xs text-right text-light-muted dark:text-dark-muted mt-1">{form.description.length}/1000</p>
                </div>

                {/* Banner image */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Banner Image {!editId && <span className="text-red-400">*</span>}
                  </label>
                  <input ref={fileRef} type="file" accept="image/*" onChange={handleBannerChange} className="hidden" />
                  <div
                    onClick={() => fileRef.current.click()}
                    className="border-2 border-dashed border-light-border dark:border-dark-border rounded-xl p-4 cursor-pointer hover:border-accent hover:bg-accent/5 transition-all group"
                  >
                    {form.imagePreview ? (
                      <div className="relative">
                        <img src={form.imagePreview} alt="Banner preview" className="w-full h-52 object-cover rounded-lg" />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 rounded-lg transition-opacity">
                          <p className="text-white text-sm font-medium">Click to change banner</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 py-8 text-gray-400">
                        <PhotoIcon className="w-10 h-10" />
                        <p className="text-sm font-medium">Click to upload banner image</p>
                        <p className="text-xs">JPG, PNG, WebP · Max 10 MB</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* ── Content Blocks ────────────────────────────────────────── */}
                <div>
                  {/* Section header + Add buttons */}
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Content Blocks</p>
                      <p className="text-xs text-light-muted dark:text-dark-muted mt-0.5">
                        Build your article with alternating text and image blocks
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {/* ✅ type="button" prevents form submit */}
                      <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); addBlock('text'); }}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-200 dark:border-blue-500/30 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 text-xs font-semibold transition-all"
                      >
                        <DocumentTextIcon className="w-3.5 h-3.5" />
                        + Text Block
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); addBlock('image'); }}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-xs font-semibold transition-all"
                      >
                        <PhotoIcon className="w-3.5 h-3.5" />
                        + Image Block
                      </button>
                    </div>
                  </div>

                  {/* Blocks list */}
                  {form.contentBlocks.length === 0 ? (
                    <div className="border-2 border-dashed border-light-border dark:border-dark-border rounded-xl p-10 text-center">
                      <Squares2X2Icon className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">No content blocks yet</p>
                      <p className="text-xs text-light-muted dark:text-dark-muted mt-1">
                        Click <span className="font-semibold text-blue-500">+ Text Block</span> or <span className="font-semibold text-emerald-500">+ Image Block</span> above
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {form.contentBlocks.map((block, idx) => (
                        <BlockEditor
                          key={block.id}
                          block={block}
                          index={idx}
                          total={form.contentBlocks.length}
                          onChange={(updated) => updateBlock(block.id, updated)}
                          onRemove={() => removeBlock(block.id)}
                          onMoveUp={() => moveBlock(idx, -1)}
                          onMoveDown={() => moveBlock(idx, 1)}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Legacy content (optional fallback) */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Legacy Content
                    <span className="ml-2 text-xs font-normal text-light-muted dark:text-dark-muted">(optional — used when no blocks added)</span>
                  </label>
                  <textarea rows={4} value={form.content}
                    onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                    placeholder="Plain / HTML content for backward compatibility…"
                    className="input-field resize-y" />
                </div>

                {/* Author + Category */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Author</label>
                    <input type="text" value={form.author}
                      onChange={(e) => setForm((f) => ({ ...f, author: e.target.value }))}
                      placeholder="DailyNews Staff" className="input-field" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Category *</label>
                    <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className="input-field">
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>

                {/* Tags */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Tags <span className="ml-1 text-xs font-normal text-light-muted dark:text-dark-muted">(select multiple)</span>
                  </label>
                  <TagSelector selectedTags={form.tags} onChange={(tags) => setForm((f) => ({ ...f, tags }))} />
                </div>

                {/* Featured toggle */}
                <div className="flex items-center gap-3 p-4 rounded-xl bg-yellow-50 dark:bg-yellow-500/10 border border-yellow-200 dark:border-yellow-500/20">
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, isFeatured: !f.isFeatured }))}
                    className={`relative w-10 h-5 rounded-full transition-colors duration-200 flex-shrink-0 ${form.isFeatured ? 'bg-accent' : 'bg-gray-300 dark:bg-dark-border'}`}
                  >
                    <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${form.isFeatured ? 'translate-x-5' : 'translate-x-0.5'}`} />
                  </button>
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">⭐ Set as Featured</p>
                    <p className="text-xs text-light-muted dark:text-dark-muted">Displayed in the Hero section</p>
                  </div>
                </div>

                {/* Submit row */}
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={closeModal} className="btn-outline flex-1">Cancel</button>
                  <button type="submit" disabled={uploading} className="btn-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-70">
                    {uploading
                      ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Uploading…</>
                      : editId ? '💾 Update Article' : '🚀 Publish Article'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete confirm ─────────────────────────────────────────────────── */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-dark-card rounded-2xl shadow-2xl w-full max-w-sm border border-light-border dark:border-dark-border p-6">
            <div className="text-center mb-5">
              <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-500/10 flex items-center justify-center mx-auto mb-3">
                <TrashIcon className="w-7 h-7 text-red-500" />
              </div>
              <h3 className="font-serif text-xl font-bold text-gray-900 dark:text-white">Delete Article?</h3>
              <p className="text-sm text-light-muted dark:text-dark-muted mt-2 line-clamp-2">"{deleteConfirm.title}"</p>
              <p className="text-xs text-red-500 mt-2">Cannot be undone — all images will be removed from Cloudinary.</p>
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setDeleteConfirm(null)} className="btn-outline flex-1">Cancel</button>
              <button type="button" onClick={() => handleDelete(deleteConfirm.id)} className="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
