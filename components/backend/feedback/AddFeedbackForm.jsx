import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { X, Sparkles, Upload, FolderOpen, Link as LinkIcon, Trash2, Image as ImageIcon } from 'lucide-react';
import dynamic from 'next/dynamic';
import axios from 'axios';
import SeoCharCounter from '../SeoCharCounter';
import R2ImageModal from '../../editor/R2ImageModal';

// Trang /feedback/[slug] hiển thị title = `${title} – Feedback Đồng phục Univi`.
const FEEDBACK_TITLE_SUFFIX = ' – Feedback Đồng phục Univi';

const SimpleEditor = dynamic(() => import('../../editor/SimpleEditor'), { ssr: false });

const getShortImageLabel = (url = '') => {
  if (!url) return '';
  try {
    const clean = url.split('?')[0].split('#')[0];
    const parts = clean.split('/').filter(Boolean);
    return parts.length > 0 ? decodeURIComponent(parts[parts.length - 1]) : url;
  } catch {
    return url;
  }
};

export default function AddFeedbackForm({ onSuccess, onCancel, editingProject = null }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingDesc, setIsGeneratingDesc] = useState(false);
  const [isGeneratingOverview, setIsGeneratingOverview] = useState(false);
  const isEditMode = !!editingProject;

  const [images, setImages] = useState([
    { src: '', aspectRatio: 'landscape', width: 16, height: 9 },
  ]);

  const [r2ModalState, setR2ModalState] = useState({
    visible: false,
    tab: 'manage',
    target: null,
    initialFiles: null,
  });
  const [dragZone, setDragZone] = useState(null);
  const [showMainLinkInput, setShowMainLinkInput] = useState(false);
  const [showLogoLinkInput, setShowLogoLinkInput] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    customer: '',
    category: 'Đồng phục thể thao',
    industry: '',
    description: '',
    metaDescription: '',
    overview: '',
    logo: '',
    rating: 5,
    location: '',
    employeeCount: '',
    serviceTags: '',
    productLines: '',
    year: new Date().getFullYear(),
  });

  useEffect(() => {
    if (editingProject) {
      setFormData({
        title: editingProject.title || '',
        slug: editingProject.slug || '',
        customer: editingProject.customer || '',
        category: editingProject.category || 'Đồng phục thể thao',
        industry: editingProject.industry || '',
        description: editingProject.description || '',
        metaDescription: editingProject.metaDescription || '',
        overview: editingProject.overview || '',
        logo: editingProject.logo || '',
        rating: typeof editingProject.rating === 'number' ? editingProject.rating : 5,
        location: editingProject.location || '',
        employeeCount: editingProject.employeeCount || '',
        serviceTags: editingProject.serviceTags || '',
        productLines: typeof editingProject.productLines === 'number' ? editingProject.productLines : '',
        year: editingProject.year || new Date().getFullYear(),
      });

      const imageArray = [
        { src: editingProject.image || '', aspectRatio: 'landscape', width: 4, height: 3 },
      ];
      if (editingProject.gallery && Array.isArray(editingProject.gallery)) {
        editingProject.gallery.forEach((img) => {
          if (img && img.src) {
            imageArray.push({
              src: img.src || '',
              aspectRatio: img.aspectRatio || 'landscape-3-4',
              width: img.width || 4,
              height: img.height || 3,
            });
          }
        });
      }
      setImages(imageArray);
      setShowMainLinkInput(false);
      setShowLogoLinkInput(false);
    } else {
      setFormData({
        title: '',
        slug: '',
        customer: '',
        category: 'Đồng phục thể thao',
        industry: '',
        description: '',
        metaDescription: '',
        overview: '',
        logo: '',
        rating: 5,
        location: '',
        employeeCount: '',
        serviceTags: '',
        productLines: '',
        year: new Date().getFullYear(),
      });
      setImages([
        { src: '', aspectRatio: 'landscape', width: 16, height: 9 },
      ]);
      setShowMainLinkInput(false);
      setShowLogoLinkInput(false);
    }
  }, [editingProject]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageUrlChange = (index, url) => {
    setImages((prev) => {
      const newImgs = [...prev];
      if (!newImgs[index]) newImgs[index] = { src: '', aspectRatio: 'landscape', width: 16, height: 9 };
      newImgs[index].src = url;
      return newImgs;
    });
  };

  const handleAspectRatioChange = (index, ratio) => {
    setImages((prev) => {
      const newImgs = [...prev];
      let w = 16,
        h = 9;
      if (ratio === 'square') {
        w = 1;
        h = 1;
      }
      if (ratio === 'portrait') {
        w = 3;
        h = 4;
      }
      if (ratio === 'landscape-3-4') {
        w = 4;
        h = 3;
      }
      newImgs[index] = { ...newImgs[index], aspectRatio: ratio, width: w, height: h };
      return newImgs;
    });
  };

  const handleWidthChange = (index, w) => {
    setImages((prev) => {
      const newImgs = [...prev];
      newImgs[index] = { ...newImgs[index], width: parseInt(w) || 16 };
      return newImgs;
    });
  };

  const handleHeightChange = (index, h) => {
    setImages((prev) => {
      const newImgs = [...prev];
      newImgs[index] = { ...newImgs[index], height: parseInt(h) || 9 };
      return newImgs;
    });
  };

  const handleToggleGalleryLink = (index) => {
    setImages((prev) =>
      prev.map((img, i) => (i === index ? { ...img, showLink: !img.showLink } : img))
    );
  };

  // Mở Cloudflare R2 modal (chọn ảnh có sẵn hoặc tải ảnh lên R2)
  const openR2Modal = (target, tab = 'manage', initialFiles = null) => {
    setR2ModalState({
      visible: true,
      tab,
      target,
      initialFiles,
    });
  };

  const closeR2Modal = () => {
    setR2ModalState((prev) => ({
      ...prev,
      visible: false,
      initialFiles: null,
    }));
  };

  const isR2MultiTarget = r2ModalState.target?.type === 'gallery-add';

  const handleR2SelectSingle = (result) => {
    const url = result?.src;
    const target = r2ModalState.target;
    if (!url || !target) return;

    if (target.type === 'main') {
      setImages((prev) => {
        if (!prev.length) {
          return [{ src: url, aspectRatio: 'landscape', width: 16, height: 9 }];
        }
        const next = [...prev];
        next[0] = { ...next[0], src: url };
        return next;
      });
    } else if (target.type === 'logo') {
      setFormData((prev) => ({ ...prev, logo: url }));
    } else if (target.type === 'gallery-replace') {
      setImages((prev) =>
        prev.map((img, i) => (i === target.index ? { ...img, src: url } : img))
      );
    } else if (target.type === 'gallery-add') {
      setImages((prev) => [
        ...prev,
        { src: url, width: 4, height: 3, aspectRatio: 'landscape-3-4', showLink: false },
      ]);
    }
  };

  const handleR2SelectMultiple = (results) => {
    const validUrls = (results || []).map((r) => r?.src).filter(Boolean);
    const target = r2ModalState.target;
    if (validUrls.length === 0 || !target) return;

    if (target.type === 'gallery-add') {
      const newItems = validUrls.map((url) => ({
        src: url,
        width: 4,
        height: 3,
        aspectRatio: 'landscape-3-4',
        showLink: false,
      }));
      setImages((prev) => [...prev, ...newItems]);
    } else {
      handleR2SelectSingle({ src: validUrls[0] });
    }
  };

  const handleZoneDrop = (e, target) => {
    e.preventDefault();
    setDragZone(null);
    const droppedFiles = Array.from(e.dataTransfer?.files || []).filter((f) =>
      f.type.startsWith('image/')
    );
    if (droppedFiles.length === 0) {
      toast.error('Vui lòng kéo thả file định dạng ảnh (JPG, PNG, WEBP...)');
      return;
    }
    const isMulti = target.type === 'gallery-add';
    openR2Modal(target, 'upload', isMulti ? droppedFiles : [droppedFiles[0]]);
  };

  // Tạo mô tả ngắn gọn bằng AI dựa theo thông tin đối tác & Knowledge Base Univi
  const handleGenerateAiDescription = async () => {
    const cust = formData.customer?.trim();
    const title = formData.title?.trim();

    if (!cust && !title) {
      toast.error('Vui lòng nhập Tên khách hàng hoặc Tiêu đề trước khi tạo mô tả bằng AI!');
      return;
    }

    setIsGeneratingDesc(true);
    try {
      const { data } = await axios.post('/api/ai/generate', {
        type: 'feedback_description',
        customer: cust,
        title: title,
        category: formData.category,
        industry: formData.industry,
        location: formData.location,
        employeeCount: formData.employeeCount,
        serviceTags: formData.serviceTags,
      });

      if (data?.description) {
        setFormData((prev) => ({ ...prev, description: data.description }));
        toast.success(
          data.fallback
            ? 'Đã tạo mô tả Feedback từ Bộ tri thức Univi!'
            : 'Đã tạo mô tả ngắn bằng Gemini AI thành công!'
        );
      }
    } catch (err) {
      console.error('Lỗi tạo mô tả feedback bằng AI:', err);
      toast.error(err.response?.data?.error || 'Không thể tạo mô tả bằng Gemini AI. Vui lòng thử lại!');
    } finally {
      setIsGeneratingDesc(false);
    }
  };

  // Tạo & tối ưu Tổng quan chi tiết bằng AI dựa theo thông tin đối tác & Knowledge Base Univi
  const handleGenerateAiOverview = async () => {
    const cust = formData.customer?.trim();
    const title = formData.title?.trim();
    const currentOverview = formData.overview?.trim() || '';

    if (!cust && !title && currentOverview.length < 20) {
      toast.error('Vui lòng nhập Tên khách hàng hoặc Tiêu đề trước khi tạo Tổng quan bằng AI!');
      return;
    }

    setIsGeneratingOverview(true);
    try {
      const { data } = await axios.post('/api/ai/generate', {
        type: 'feedback_overview',
        customer: cust,
        title: title,
        category: formData.category,
        industry: formData.industry,
        location: formData.location,
        employeeCount: formData.employeeCount,
        serviceTags: formData.serviceTags,
        year: formData.year,
        overview: currentOverview,
      });

      const newOverview = data?.overview || data?.content;
      if (newOverview) {
        setFormData((prev) => ({ ...prev, overview: newOverview }));
        toast.success(
          data.fallback
            ? 'Đã tạo Tổng quan Feedback từ Bộ tri thức Univi!'
            : 'Đã tạo Tổng quan chi tiết bằng Gemini AI thành công!'
        );
      }
    } catch (err) {
      console.error('Lỗi tạo tổng quan feedback bằng AI:', err);
      toast.error(err.response?.data?.error || 'Không thể tạo Tổng quan bằng Gemini AI. Vui lòng thử lại!');
    } finally {
      setIsGeneratingOverview(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title?.trim()) {
      toast.error('Vui lòng nhập Tiêu đề feedback!');
      return;
    }
    if (!formData.customer?.trim()) {
      toast.error('Vui lòng nhập Tên khách hàng / Đơn vị!');
      return;
    }
    if (!images[0]?.src?.trim()) {
      toast.error('Vui lòng chọn Ảnh đại diện chính!');
      return;
    }
    // Meta description bắt buộc, không tự lấy từ mô tả hay overview (Bước 9.5).
    if (!formData.metaDescription?.trim()) {
      toast.error('Vui lòng nhập Meta description (120–160 ký tự)!');
      return;
    }

    setIsSubmitting(true);
    try {
      const validGallery = images
        .slice(1)
        .filter((img) => img && typeof img.src === 'string' && img.src.trim())
        .map((img) => ({
          src: img.src.trim(),
          aspectRatio: img.aspectRatio || 'landscape-3-4',
          width: Number(img.width) || 4,
          height: Number(img.height) || 3,
        }));

      const payload = {
        ...formData,
        rating: formData.rating === '' ? 5 : Number(formData.rating),
        productLines: formData.productLines === '' ? 0 : Number(formData.productLines),
        year: formData.year === '' ? new Date().getFullYear() : Number(formData.year),
        image: images[0]?.src?.trim() || '',
        gallery: validGallery,
      };

      // Create or sanitize slug safely
      const sourceSlug = payload.slug || payload.title;
      payload.slug = sourceSlug
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');

      if (isEditMode) {
        payload.id = editingProject._id || editingProject.id;
      }

      const res = await fetch('/api/feedback', {
        method: isEditMode ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        toast.success(isEditMode ? 'Cập nhật feedback thành công!' : 'Thêm feedback thành công!');
        if (onSuccess) onSuccess(data.data);
      } else {
        toast.error(data.message || data.error || 'Lỗi từ máy chủ khi lưu feedback');
      }
    } catch (err) {
      console.error('Lỗi lưu feedback:', err);
      toast.error('Lỗi kết nối khi lưu feedback');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white shadow-lg rounded-xl p-6 sm:p-8 container mx-auto">
      <div className="flex items-center justify-between pb-4 mb-6 border-b border-gray-200">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">
            {isEditMode ? '✏️ Chỉnh sửa Feedback' : '➕ Thêm Feedback mới'}
          </h2>
          {isEditMode && (
            <p className="text-sm text-gray-500 mt-1">
              Đang chỉnh sửa cho đối tác: <strong className="text-gray-800">{editingProject.customer || editingProject.title}</strong>
            </p>
          )}
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            ← Quay lại danh sách
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tiêu đề *</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97]"
              placeholder="VD: Đồng phục phòng tập California Fitness & Yoga..."
            />
            <SeoCharCounter kind="title" value={formData.title} suffix={FEEDBACK_TITLE_SUFFIX} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Đường dẫn (Slug)</label>
            <input
              type="text"
              name="slug"
              value={formData.slug}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97]"
              placeholder="VD: dong-phuc-phong-tap-california (để trống tự tạo)"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tên khách hàng / Đơn vị *</label>
            <input
              type="text"
              name="customer"
              value={formData.customer}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97]"
              placeholder="VD: California Fitness, FitCity Gym..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Danh mục</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97]"
            >
              <option value="Đồng phục thể thao">Đồng phục thể thao</option>
              <option value="Đồng phục CLB">Đồng phục CLB</option>
              <option value="Đồng phục doanh nghiệp">Đồng phục doanh nghiệp</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Ngành / Bộ môn (hiển thị badge trên thẻ)</label>
            <select
              name="industry"
              value={formData.industry}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97]"
            >
              <option value="">Không có</option>
              <option value="Gym">Gym</option>
              <option value="Yoga">Yoga</option>
              <option value="Pickleball">Pickleball</option>
              <option value="Fitness">Fitness</option>
              <option value="MMA">MMA</option>
              <option value="Running">Running</option>
              <option value="Golf">Golf</option>
              <option value="Tennis">Tennis</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Ảnh đại diện chính - Cloudflare R2 */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">Ảnh đại diện chính *</label>
              <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full bg-orange-50 text-orange-700 border border-orange-200">
                Cloudflare R2
              </span>
            </div>

            <div
              className={`rounded-xl border-2 p-3.5 transition-all ${
                dragZone === 'main'
                  ? 'border-[#105d97] bg-blue-50/60 border-dashed'
                  : images[0]?.src
                  ? 'border-gray-200 bg-gray-50/60'
                  : 'border-dashed border-gray-300 bg-gray-50/40 hover:border-[#105d97]/60'
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragZone('main');
              }}
              onDragLeave={() => setDragZone((prev) => (prev === 'main' ? null : prev))}
              onDrop={(e) => handleZoneDrop(e, { type: 'main' })}
            >
              {images[0]?.src ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div
                      onClick={() => openR2Modal({ type: 'main' }, 'manage')}
                      title="Bấm để đổi ảnh từ kho R2"
                      className="relative w-28 h-20 rounded-lg border border-gray-200 overflow-hidden bg-white shrink-0 cursor-pointer group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={images[0].src}
                        alt="Cover Preview"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-xs font-medium text-gray-700 truncate mb-2"
                        title={images[0].src}
                      >
                        {getShortImageLabel(images[0].src)}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => openR2Modal({ type: 'main' }, 'manage')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-blue-50 text-[#105d97] border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer"
                          title="Chọn ảnh có sẵn trên Cloudflare R2"
                        >
                          <FolderOpen size={13} />
                          Chọn từ R2
                        </button>
                        <button
                          type="button"
                          onClick={() => openR2Modal({ type: 'main' }, 'upload')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#105d97] text-white hover:bg-[#0a4572] transition-colors cursor-pointer"
                          title="Tải ảnh mới lên Cloudflare R2"
                        >
                          <Upload size={13} />
                          Tải lên R2
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowMainLinkInput((v) => !v)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            showMainLinkInput
                              ? 'bg-gray-200 text-gray-800 border-gray-300'
                              : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                          }`}
                          title="Tùy chọn phụ: dán hoặc sửa đường dẫn ảnh thủ công"
                        >
                          <LinkIcon size={12} />
                          {showMainLinkInput ? 'Ẩn link' : 'Dán link'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleImageUrlChange(0, '')}
                          className="inline-flex items-center p-1.5 text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                          title="Xóa ảnh đại diện"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {showMainLinkInput && (
                    <input
                      type="text"
                      value={images[0]?.src || ''}
                      onChange={(e) => handleImageUrlChange(0, e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97] bg-white"
                      placeholder="Tùy chọn phụ: dán URL ảnh (VD: https://... hoặc /images/feedback/cover.jpg)"
                    />
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-lg bg-blue-50 text-[#105d97] flex items-center justify-center shrink-0">
                      <Upload size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800">
                        Chọn ảnh đại diện từ R2 hoặc tải ảnh mới lên
                      </p>
                      <p className="text-xs text-gray-500">
                        Kéo thả ảnh trực tiếp vào khung này (JPG, PNG, WEBP)
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openR2Modal({ type: 'main' }, 'upload')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#105d97] text-white hover:bg-[#0a4572] transition-colors cursor-pointer"
                    >
                      <Upload size={13} />
                      Tải ảnh lên R2
                    </button>
                    <button
                      type="button"
                      onClick={() => openR2Modal({ type: 'main' }, 'manage')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-50 text-[#105d97] border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      <FolderOpen size={13} />
                      Chọn từ thư viện R2
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowMainLinkInput((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        showMainLinkInput
                          ? 'bg-gray-200 text-gray-800 border-gray-300'
                          : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <LinkIcon size={12} />
                      {showMainLinkInput ? 'Ẩn ô dán link' : 'Hoặc dán link'}
                    </button>
                  </div>
                  {showMainLinkInput && (
                    <input
                      type="text"
                      value={images[0]?.src || ''}
                      onChange={(e) => handleImageUrlChange(0, e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97] bg-white"
                      placeholder="/images/feedback/cover.jpg hoặc URL ảnh"
                    />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Logo khách hàng - Cloudflare R2 */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">Logo khách hàng (hiển thị góc thẻ)</label>
              <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full bg-orange-50 text-orange-700 border border-orange-200">
                Cloudflare R2
              </span>
            </div>

            <div
              className={`rounded-xl border-2 p-3.5 transition-all ${
                dragZone === 'logo'
                  ? 'border-[#105d97] bg-blue-50/60 border-dashed'
                  : formData.logo
                  ? 'border-gray-200 bg-gray-50/60'
                  : 'border-dashed border-gray-300 bg-gray-50/40 hover:border-[#105d97]/60'
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragZone('logo');
              }}
              onDragLeave={() => setDragZone((prev) => (prev === 'logo' ? null : prev))}
              onDrop={(e) => handleZoneDrop(e, { type: 'logo' })}
            >
              {formData.logo ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div
                      onClick={() => openR2Modal({ type: 'logo' }, 'manage')}
                      title="Bấm để đổi logo từ kho R2"
                      className="relative w-20 h-20 rounded-lg border border-gray-200 overflow-hidden bg-white p-1.5 shrink-0 cursor-pointer flex items-center justify-center"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={formData.logo}
                        alt="Logo Preview"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-xs font-medium text-gray-700 truncate mb-2"
                        title={formData.logo}
                      >
                        {getShortImageLabel(formData.logo)}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => openR2Modal({ type: 'logo' }, 'manage')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-blue-50 text-[#105d97] border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer"
                          title="Chọn logo có sẵn trên Cloudflare R2"
                        >
                          <FolderOpen size={13} />
                          Chọn từ R2
                        </button>
                        <button
                          type="button"
                          onClick={() => openR2Modal({ type: 'logo' }, 'upload')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#105d97] text-white hover:bg-[#0a4572] transition-colors cursor-pointer"
                          title="Tải logo mới lên Cloudflare R2"
                        >
                          <Upload size={13} />
                          Tải lên R2
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowLogoLinkInput((v) => !v)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            showLogoLinkInput
                              ? 'bg-gray-200 text-gray-800 border-gray-300'
                              : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                          }`}
                          title="Tùy chọn phụ: dán hoặc sửa đường dẫn logo thủ công"
                        >
                          <LinkIcon size={12} />
                          {showLogoLinkInput ? 'Ẩn link' : 'Dán link'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, logo: '' }))}
                          className="inline-flex items-center p-1.5 text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                          title="Xóa logo"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {showLogoLinkInput && (
                    <input
                      type="text"
                      name="logo"
                      value={formData.logo}
                      onChange={handleChange}
                      className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97] bg-white"
                      placeholder="/images/feedback/logo-khach-hang.png hoặc URL logo"
                    />
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-lg bg-blue-50 text-[#105d97] flex items-center justify-center shrink-0">
                      <ImageIcon size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800">
                        Chọn logo từ R2 hoặc tải logo mới lên
                      </p>
                      <p className="text-xs text-gray-500">
                        Kéo thả logo vào đây (nên dùng PNG nền trong suốt)
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openR2Modal({ type: 'logo' }, 'upload')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#105d97] text-white hover:bg-[#0a4572] transition-colors cursor-pointer"
                    >
                      <Upload size={13} />
                      Tải logo lên R2
                    </button>
                    <button
                      type="button"
                      onClick={() => openR2Modal({ type: 'logo' }, 'manage')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-50 text-[#105d97] border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      <FolderOpen size={13} />
                      Chọn từ thư viện R2
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowLogoLinkInput((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        showLogoLinkInput
                          ? 'bg-gray-200 text-gray-800 border-gray-300'
                          : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <LinkIcon size={12} />
                      {showLogoLinkInput ? 'Ẩn ô dán link' : 'Hoặc dán link'}
                    </button>
                  </div>
                  {showLogoLinkInput && (
                    <input
                      type="text"
                      name="logo"
                      value={formData.logo}
                      onChange={handleChange}
                      className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97] bg-white"
                      placeholder="/images/feedback/logo-khach-hang.png hoặc URL logo"
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* META DESCRIPTION (bắt buộc) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Meta description (hiển thị trên Google) *</label>
          <textarea
            name="metaDescription"
            value={formData.metaDescription}
            onChange={handleChange}
            rows="2"
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97]"
            placeholder="Viết riêng cho Google, 120–160 ký tự. Không để trống: hệ thống không tự lấy mô tả hay nội dung làm meta."
          />
          <SeoCharCounter kind="meta" value={formData.metaDescription} />
        </div>

        {/* MÔ TẢ NGẮN GỌN + NÚT TẠO AI */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-gray-700">Mô tả ngắn gọn</label>
            <button
              type="button"
              onClick={handleGenerateAiDescription}
              disabled={isGeneratingDesc}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-sm transition-all disabled:opacity-60 cursor-pointer"
              title="Tự động tạo mô tả ngắn dựa trên thông tin đối tác và Bộ tri thức Univi"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isGeneratingDesc ? 'animate-spin' : ''}`} />
              {isGeneratingDesc ? 'AI đang tạo mô tả...' : 'Tạo mô tả bằng Gemini AI'}
            </button>
          </div>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows="3"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97]"
            placeholder="VD: Hệ thống phòng tập thông minh cao cấp..."
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Đánh giá (0-5)</label>
            <input
              type="number"
              name="rating"
              value={formData.rating}
              onChange={handleChange}
              min="0"
              max="5"
              step="0.1"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tỉnh/Thành</label>
            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97]"
              placeholder="Hà Nội"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Nhân sự</label>
            <input
              type="text"
              name="employeeCount"
              value={formData.employeeCount}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97]"
              placeholder="120+"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Số dòng sản phẩm</label>
            <input
              type="number"
              name="productLines"
              value={formData.productLines}
              onChange={handleChange}
              min="0"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97]"
              placeholder="3"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Năm hợp tác</label>
            <input
              type="number"
              name="year"
              value={formData.year}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97]"
              placeholder="2024"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Sản phẩm / Dịch vụ (cách nhau bởi dấu phẩy)</label>
          <input
            type="text"
            name="serviceTags"
            value={formData.serviceTags}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#105d97]"
            placeholder="Coach, PT, Sale, Áo polo, Tanktop..."
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-sm font-medium text-gray-700">
              Ảnh bổ sung / Gallery (Thiết lập tỉ lệ)
            </label>
            <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full bg-orange-50 text-orange-700 border border-orange-200">
              Cloudflare R2
            </span>
          </div>
          <p className="text-sm text-gray-500 mb-3">
            Chọn / tải ảnh qua R2 và nhập tỷ lệ ảnh (width x height) để hiển thị trong React Photo Gallery.
          </p>

          <div className="space-y-2.5 mb-3">
            {images.slice(1).map((img, idx) => {
              const index = idx + 1;
              return (
                <div key={index} className="border border-gray-200 p-2.5 rounded-xl bg-gray-50/70">
                  <div className="flex flex-wrap gap-2.5 items-center">
                    <div
                      onClick={() => openR2Modal({ type: 'gallery-replace', index }, 'manage')}
                      title="Bấm để đổi ảnh từ kho R2"
                      className="relative w-16 h-16 border border-gray-300 rounded-lg overflow-hidden flex-shrink-0 bg-white cursor-pointer flex items-center justify-center group"
                    >
                      {img.src ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={img.src}
                          alt={`Preview ${index}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <ImageIcon size={18} className="text-gray-400" />
                      )}
                    </div>

                    <div className="flex-1 min-w-[180px]">
                      <p
                        className={`text-xs font-medium truncate mb-1.5 ${
                          img.src ? 'text-gray-700' : 'text-gray-400 italic'
                        }`}
                        title={img.src || `Ảnh bổ sung #${index}`}
                      >
                        {img.src ? getShortImageLabel(img.src) : `Ảnh bổ sung #${index} (chưa chọn)`}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => openR2Modal({ type: 'gallery-replace', index }, 'manage')}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-blue-50 text-[#105d97] border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer"
                          title="Chọn ảnh từ kho R2"
                        >
                          <FolderOpen size={12} />
                          Chọn R2
                        </button>
                        <button
                          type="button"
                          onClick={() => openR2Modal({ type: 'gallery-replace', index }, 'upload')}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-[#105d97] text-white hover:bg-[#0a4572] transition-colors cursor-pointer"
                          title="Tải ảnh mới lên R2"
                        >
                          <Upload size={12} />
                          Tải R2
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleGalleryLink(index)}
                          className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                            img.showLink
                              ? 'bg-gray-200 text-gray-800 border-gray-300'
                              : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-100'
                          }`}
                          title="Tùy chọn phụ: dán hoặc sửa link ảnh"
                        >
                          <LinkIcon size={11} />
                          {img.showLink ? 'Ẩn link' : 'Link'}
                        </button>
                      </div>
                    </div>

                    <div className="flex gap-1 items-center flex-shrink-0">
                      <span className="text-xs text-gray-500 font-medium">W:</span>
                      <input
                        type="number"
                        value={img.width || 4}
                        onChange={(e) => handleWidthChange(index, e.target.value)}
                        className="w-12 px-2 py-1.5 border border-gray-300 rounded-md text-sm text-center bg-white"
                      />
                      <span className="text-xs text-gray-500 font-medium ml-1">H:</span>
                      <input
                        type="number"
                        value={img.height || 3}
                        onChange={(e) => handleHeightChange(index, e.target.value)}
                        className="w-12 px-2 py-1.5 border border-gray-300 rounded-md text-sm text-center bg-white"
                      />
                    </div>

                    <select
                      value={img.aspectRatio || 'landscape-3-4'}
                      onChange={(e) => handleAspectRatioChange(index, e.target.value)}
                      className="w-32 px-2 py-1.5 border border-gray-300 rounded-md text-sm flex-shrink-0 bg-white"
                    >
                      <option value="landscape">Ngang 16:9</option>
                      <option value="landscape-3-4">Ngang 4:3</option>
                      <option value="square">Vuông 1:1</option>
                      <option value="portrait">Dọc 3:4</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => setImages(images.filter((_, i) => i !== index))}
                      className="p-1.5 bg-red-50 text-red-600 rounded-md hover:bg-red-100 transition-colors flex-shrink-0 cursor-pointer"
                      title="Xóa ảnh này"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {img.showLink && (
                    <div className="mt-2 pt-2 border-t border-gray-200">
                      <input
                        type="text"
                        value={img.src}
                        onChange={(e) => handleImageUrlChange(index, e.target.value)}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#105d97] text-sm bg-white"
                        placeholder={`/images/feedback/anh-${index + 1}.jpg hoặc URL ảnh`}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Thanh thêm ảnh Gallery qua R2 + kéo thả nhiều ảnh */}
          <div
            className={`rounded-xl border-2 border-dashed p-3.5 transition-all flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
              dragZone === 'gallery'
                ? 'border-[#105d97] bg-blue-50/70'
                : 'border-gray-300 bg-gray-50/50 hover:border-[#105d97]/60'
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragZone('gallery');
            }}
            onDragLeave={() => setDragZone((prev) => (prev === 'gallery' ? null : prev))}
            onDrop={(e) => handleZoneDrop(e, { type: 'gallery-add' })}
          >
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openR2Modal({ type: 'gallery-add' }, 'manage')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-50 text-[#105d97] border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer"
              >
                <FolderOpen size={14} />
                Chọn ảnh từ R2
              </button>
              <button
                type="button"
                onClick={() => openR2Modal({ type: 'gallery-add' }, 'upload')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#105d97] text-white hover:bg-[#0a4572] transition-colors cursor-pointer"
              >
                <Upload size={14} />
                Tải ảnh lên R2
              </button>
              <button
                type="button"
                onClick={() =>
                  setImages([
                    ...images,
                    { src: '', width: 4, height: 3, aspectRatio: 'landscape-3-4', showLink: true },
                  ])
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-white text-gray-600 border border-gray-300 hover:bg-gray-100 transition-colors cursor-pointer"
                title="Tùy chọn phụ: thêm dòng để dán link ảnh thủ công"
              >
                <LinkIcon size={13} />
                + Dán link ảnh
              </button>
            </div>
            <span className="text-xs text-gray-500">
              Có thể chọn hoặc kéo thả nhiều ảnh vào đây để tải lên R2
            </span>
          </div>
        </div>

        {/* TỔNG QUAN * + NÚT TẠO / TỐI ƯU AI */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-gray-700">Tổng quan *</label>
            <button
              type="button"
              onClick={handleGenerateAiOverview}
              disabled={isGeneratingOverview}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-sm transition-all disabled:opacity-60 cursor-pointer"
              title="Tự động biên soạn nội dung case study chi tiết chuẩn SEO dựa trên Knowledge Base Univi"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isGeneratingOverview ? 'animate-spin' : ''}`} />
              {isGeneratingOverview
                ? 'AI đang viết tổng quan...'
                : formData.overview && formData.overview.trim().length > 20
                ? 'Tối ưu Tổng quan chuẩn SEO'
                : 'Tạo Tổng quan bằng Gemini AI'}
            </button>
          </div>
          <SimpleEditor
            content={formData.overview || ''}
            onChange={(content) => setFormData((prev) => ({ ...prev, overview: content }))}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-6 border-t border-gray-100">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
            >
              Hủy / Quay lại danh sách
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2 bg-[#105d97] text-white rounded-lg hover:bg-[#0a4572] font-medium transition-colors disabled:opacity-60"
          >
            {isSubmitting
              ? 'Đang lưu...'
              : isEditMode
              ? 'Cập nhật Feedback'
              : 'Lưu Feedback mới'}
          </button>
        </div>
      </form>

      {/* Cloudflare R2 Media Manager Modal */}
      <R2ImageModal
        visible={r2ModalState.visible}
        onClose={closeR2Modal}
        onSelect={handleR2SelectSingle}
        onSelectMultiple={handleR2SelectMultiple}
        initialFolder=""
        initialTab={r2ModalState.tab}
        initialFiles={r2ModalState.initialFiles}
        multiple={isR2MultiTarget}
        hideArticleFields={true}
        subtitle="Chọn ảnh có sẵn hoặc tải ảnh Feedback mới lên Cloudflare R2"
        confirmLabel={isR2MultiTarget ? 'Chọn ảnh Feedback' : 'Chọn ảnh này'}
      />
    </div>
  );
}
