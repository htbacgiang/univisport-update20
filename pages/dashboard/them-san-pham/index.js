import React, { useReducer, useEffect, useCallback, useState, useRef } from 'react';
import axios from 'axios';
import AdminLayout from '../../../components/layout/AdminLayout';
import { useRouter } from 'next/router';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Editor from '../../../components/univisport/Editor';
import R2ImageModal from '../../../components/editor/R2ImageModal';
import { debounce } from 'lodash';
import { FileText, Image, Tag, Star, FileEdit, Upload, FolderOpen, X, AlertCircle, Database, Plus, Lock, Unlock, Link as LinkIcon, GripVertical, HelpCircle, Pipette, Sparkles, Loader2, Trash2 } from 'lucide-react';
import styles from '../../../styles/add-product.module.css';
import { ReactSortable } from 'react-sortablejs';
import { getProductLineOptions, getCollarTypeOptions } from '../../../lib/productTaxonomy';
import { countProductContentWords, getMinIndexableWords } from '../../../lib/productContent';
import SeoCharCounter from '../../../components/backend/SeoCharCounter';

// Trang /san-pham/[slug] hiển thị title = `${name} - Đồng Phục Univi`.
const PRODUCT_TITLE_SUFFIX = ' - Đồng Phục Univi';

// Helper hiển thị ngắn gọn tên file / nguồn ảnh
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

// Vietnamese to ASCII for slug generation
const vietnameseToAscii = (str) => {
  const vietnameseMap = {
    'à': 'a', 'á': 'a', 'ả': 'a', 'ã': 'a', 'ạ': 'a',
    'ă': 'a', 'ằ': 'a', 'ắ': 'a', 'ẳ': 'a', 'ẵ': 'a', 'ặ': 'a',
    'â': 'a', 'ầ': 'a', 'ấ': 'a', 'ẩ': 'a', 'ẫ': 'a', 'ậ': 'a',
    'è': 'e', 'é': 'e', 'ẻ': 'e', 'ẽ': 'e', 'ẹ': 'e',
    'ê': 'e', 'ề': 'e', 'ế': 'e', 'ể': 'e', 'ễ': 'e', 'ệ': 'e',
    'ì': 'i', 'í': 'i', 'ỉ': 'i', 'ĩ': 'i', 'ị': 'i',
    'ò': 'o', 'ó': 'o', 'ỏ': 'o', 'õ': 'o', 'ọ': 'o',
    'ô': 'o', 'ồ': 'o', 'ố': 'o', 'ổ': 'o', 'ỗ': 'o', 'ộ': 'o',
    'ơ': 'o', 'ờ': 'o', 'ớ': 'o', 'ở': 'o', 'ỡ': 'o', 'ợ': 'o',
    'ù': 'u', 'ú': 'u', 'ủ': 'u', 'ũ': 'u', 'ụ': 'u',
    'ư': 'u', 'ừ': 'u', 'ứ': 'u', 'ử': 'u', 'ữ': 'u', 'ự': 'u',
    'ỳ': 'y', 'ý': 'y', 'ỷ': 'y', 'ỹ': 'y', 'ỵ': 'y',
    'đ': 'd',
    'À': 'A', 'Á': 'A', 'Ả': 'A', 'Ã': 'A', 'Ạ': 'A',
    'Ă': 'A', 'Ằ': 'A', 'Ắ': 'A', 'Ẳ': 'A', 'Ẵ': 'A', 'Ặ': 'A',
    'Â': 'A', 'Ầ': 'A', 'Ấ': 'A', 'Ẩ': 'A', 'Ẫ': 'A', 'Ậ': 'A',
    'È': 'E', 'É': 'E', 'Ẻ': 'E', 'Ẽ': 'E', 'Ẹ': 'E',
    'Ê': 'E', 'Ề': 'E', 'Ế': 'E', 'Ể': 'E', 'Ễ': 'E', 'Ệ': 'E',
    'Ì': 'I', 'Í': 'I', 'Ỉ': 'I', 'Ĩ': 'I', 'Ị': 'I',
    'Ò': 'O', 'Ó': 'O', 'Ỏ': 'O', 'Õ': 'O', 'Ọ': 'O',
    'Ô': 'O', 'Ồ': 'O', 'Ố': 'O', 'Ổ': 'O', 'Ỗ': 'O', 'Ộ': 'O',
    'Ơ': 'O', 'Ờ': 'O', 'Ớ': 'O', 'Ở': 'O', 'Ỡ': 'O', 'Ợ': 'O',
    'Ù': 'U', 'Ú': 'U', 'Ủ': 'U', 'Ũ': 'U', 'Ụ': 'U',
    'Ư': 'U', 'Ừ': 'U', 'Ứ': 'U', 'Ử': 'U', 'Ữ': 'U', 'Ự': 'U',
    'Ỳ': 'Y', 'Ý': 'Y', 'Ỷ': 'Y', 'Ỹ': 'Y', 'Ỵ': 'Y',
    'Đ': 'D',
  };
  return str.replace(/./g, (char) => vietnameseMap[char] || char);
};

// Generate URL-safe slug from product name or manual input
const generateSlug = (value = '') =>
  vietnameseToAscii(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/(^-|-$)/g, '');

const parseCustomerPairs = (str) => {
  if (typeof str !== 'string' || !str.trim()) return [{ name: '', link: '' }];
  const items = str
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const parts = item.split('|');
      return { name: parts[0]?.trim() || '', link: parts[1]?.trim() || '' };
    });
  return items.length > 0 ? items : [{ name: '', link: '' }];
};

const serializeCustomerPairs = (pairs) => {
  if (!Array.isArray(pairs)) return '';
  return pairs
    .filter((p) => p && p.name && p.name.trim() !== '')
    .map((p) => (p.link && p.link.trim() ? `${p.name.trim()} | ${p.link.trim()}` : p.name.trim()))
    .join(', ');
};

const shirtTypeOptions = [
  { value: 'ao-thun', label: 'Áo thun' },
  { value: 'ao-polo', label: 'Áo polo' },
];

const shirtTypeByCategory = {
  'dong-phuc-ao-thun': 'ao-thun',
  'dong-phuc-ao-polo': 'ao-polo',
};

const normalizeShirtType = (value = '', category = '') => {
  const normalized = value
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
    .replace(/[_\s]+/g, '-');

  if (['ao-thun', 'thun', 't-shirt', 'tshirt'].includes(normalized)) return 'ao-thun';
  if (['ao-polo', 'polo'].includes(normalized)) return 'ao-polo';
  return shirtTypeByCategory[category] || '';
};

// Initial state
const initialState = {
  id: null,
  maSanPham: '',
  name: '',
  image: '',
  slug: '',
  content: '',
  description: '',
  category: '',
  categoryNameVN: '',
  material: '',
  shirtType: '',
  productLine: '',
  collarType: '',
  displayOrder: 0,
  price: 0,
  originalPrice: 0,
  isNew: false,
  isFeatured: false,
  visibleOnHome: true,
  visibleOnArticle: true,
  allowIndex: false,
  rating: 5,
  reviewCount: 0,
  colors: [],
  gallery: [],
  faqs: [],
  recentCustomers: '',
};

// Reducer
function reducer(state, action) {
  switch (action.type) {
    case 'UPDATE_FIELD':
      return { ...state, [action.field]: action.value };
    case 'SET_PRODUCT':
      return { ...action.payload };
    case 'SET_COLORS':
      return { ...state, colors: action.colors };
    case 'SET_GALLERY':
      return { ...state, gallery: action.gallery };
    case 'SET_FAQS':
      return { ...state, faqs: action.faqs };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

// Categories
const categories = [
  { key: 'dong-phuc-gym', categoryNameVN: 'Đồng phục Gym', category: 'dong-phuc-gym' },
  { key: 'dong-phuc-yoga', categoryNameVN: 'Đồng phục Yoga', category: 'dong-phuc-yoga' },
  { key: 'dong-phuc-pilates', categoryNameVN: 'Đồng phục Pilates', category: 'dong-phuc-pilates' },
  { key: 'dong-phuc-pickleball', categoryNameVN: 'Đồng phục Pickleball', category: 'dong-phuc-pickleball' },
  { key: 'dong-phuc-chay-bo', categoryNameVN: 'Đồng phục Chạy bộ', category: 'dong-phuc-chay-bo' },
  { key: 'dong-phuc-mma', categoryNameVN: 'Đồng phục MMA', category: 'dong-phuc-mma' },
  { key: 'dong-phuc-golf-tennis', categoryNameVN: 'Đồng phục Golf Tennis', category: 'dong-phuc-golf-tennis' },
  { key: 'dong-phuc-ao-gio', categoryNameVN: 'Đồng phục Áo Gió', category: 'dong-phuc-ao-gio' },
  { key: 'dong-phuc-ao-polo', categoryNameVN: 'Đồng phục Áo Polo', category: 'dong-phuc-ao-polo' },
  { key: 'dp-so-mi', categoryNameVN: 'Đồng phục Sơ mi', category: 'dong-phuc-doanh-nghiep', productLine: 'so-mi' },
  { key: 'dp-vest', categoryNameVN: 'Đồng phục Vest công sở', category: 'dong-phuc-doanh-nghiep', productLine: 'vest' },
  { key: 'polo-dn', categoryNameVN: 'Polo doanh nghiệp', category: 'dong-phuc-doanh-nghiep', productLine: 'polo' },
  { key: 'dp-teambuilding', categoryNameVN: 'Đồng phục Teambuilding', category: 'dong-phuc-doanh-nghiep', productLine: 'teambuilding' },
  { key: 'dp-ao-gio-dn', categoryNameVN: 'Đồng phục Áo gió', category: 'dong-phuc-doanh-nghiep', productLine: 'ao-gio' },
  { key: 'bao-ho-lao-dong', categoryNameVN: 'Bảo hộ lao động', category: 'dong-phuc-doanh-nghiep', productLine: 'bao-ho' },
  { key: 'phu-kien-qua-tang', categoryNameVN: 'Phụ kiện & Quà tặng', category: 'dong-phuc-doanh-nghiep', productLine: 'phu-kien' },
];

export default function CreateJSONProductPage() {
  const router = useRouter();
  const { id } = router.query;
  const [formData, dispatch] = useReducer(reducer, initialState);
  const [customerPairs, setCustomerPairs] = useState([{ name: '', link: '' }]);
  const [images, setImages] = useState([
    {
      src: '',
      name: '',
      color1: '#000000',
      color2: '',
      preview: '',
    },
  ]);
  const [errors, setErrors] = useState([]);
  const [r2ModalState, setR2ModalState] = useState({
    visible: false,
    tab: 'manage',
    target: null,
    initialFiles: null,
  });
  const [dragZone, setDragZone] = useState(null);
  const [showMainLinkInput, setShowMainLinkInput] = useState(false);
  const [isSlugLocked, setIsSlugLocked] = useState(true);
  const [originalSlug, setOriginalSlug] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newProductId, setNewProductId] = useState(null);
  const [priceType, setPriceType] = useState('numeric');
  const [eyeDropperState, setEyeDropperState] = useState({ open: false, index: null, colorKey: null, hoveredColor: null });
  const eyeDropperCanvasRef = useRef(null);
  const eyeDropperImgRef = useRef(null);

  // AI assistant loading states
  const [isGeneratingDesc, setIsGeneratingDesc] = useState(false);
  const [isOptimizingContent, setIsOptimizingContent] = useState(false);
  const [namingColorIndex, setNamingColorIndex] = useState(null);
  const [isBatchNamingColors, setIsBatchNamingColors] = useState(false);
  const [isGeneratingFaqs, setIsGeneratingFaqs] = useState(false);

  // Sync colors with all images
  useEffect(() => {
    dispatch({
      type: 'SET_COLORS',
      colors: images.map((img, idx) => ({
        name: img.name || `Màu ${idx + 1}`,
        hex: img.color1 || '#000000',
        hex2: img.color2 || '',
        image: img.src || img.preview || '',
      })),
    });
  }, [images]);

  // Clean up blob URLs
  useEffect(() => {
    return () => {
      images.forEach((img) => {
        if (img.preview && typeof img.preview === 'string' && img.preview.startsWith('blob:')) {
          URL.revokeObjectURL(img.preview);
        }
      });
    };
  }, [images]);

  const handleCustomerPairChange = (index, field, value) => {
    setCustomerPairs((prev) => {
      const next = [...prev];
      if (!next[index]) next[index] = { name: '', link: '' };
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleAddCustomerRow = () => {
    setCustomerPairs((prev) => [...prev, { name: '', link: '' }]);
  };

  const handleRemoveCustomerRow = (index) => {
    setCustomerPairs((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length > 0 ? next : [{ name: '', link: '' }];
    });
  };

  // Real-time slug validation
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedCheckSlug = useCallback(
    debounce(async (slug, productId) => {
      try {
        const response = await axios.post('/api/products', { action: 'checkSlug', slug, id: productId });
        if (response.data.status !== 'success') {
          setErrors((prev) => {
            if (prev.includes('Slug đã tồn tại, vui lòng chọn slug khác')) return prev;
            return [...prev, 'Slug đã tồn tại, vui lòng chọn slug khác'];
          });
          toast.error('Slug đã tồn tại');
        } else {
          setErrors((prev) => prev.filter((err) => err !== 'Slug đã tồn tại, vui lòng chọn slug khác'));
        }
      } catch (error) {
        setErrors((prev) => [...prev, 'Không thể kiểm tra slug']);
        toast.error('Không thể kiểm tra slug');
      }
    }, 500),
    []
  );

  useEffect(() => {
    if (formData.slug && (!id || formData.slug !== originalSlug)) {
      debouncedCheckSlug(formData.slug, id);
    } else {
      // Clear error if slug is empty or matches original
      setErrors((prev) => prev.filter((err) => err !== 'Slug đã tồn tại, vui lòng chọn slug khác'));
      debouncedCheckSlug.cancel();
    }
    return () => debouncedCheckSlug.cancel();
  }, [formData.slug, id, originalSlug, debouncedCheckSlug]);

  // Fetch product for editing
  const fetchProduct = useCallback(async () => {
    try {
      const response = await axios.get(`/api/products?id=${id}`);
      const product = response.data.product || {};
      const selCat = categories.find(
        (c) => c.category === product.category && (!c.productLine || c.productLine === product.productLine)
      ) || {};

      const colorImages = (product.colors || []).map((c, idx) => ({
        src: c.image || '',
        preview: c.image || '',
        color1: c.hex || '#000000',
        color2: c.hex2 || '',
        name: c.name || `Màu ${idx + 1}`,
      }));

      // Tạo mảng ảnh: tất cả ảnh từ colors array
      const allImages = colorImages;

      dispatch({
        type: 'SET_PRODUCT',
        payload: {
          id: product.id || null,
          maSanPham: product.maSanPham || '',
          name: product.name || '',
          image: allImages.length > 0 ? allImages[0].src : '',
          slug: product.slug || '',
          content: product.content || '',
          description: product.description || '',
          category: product.category || '',
          categoryNameVN: selCat.categoryNameVN || product.categoryNameVN || '',
          price: product.price || 0,
          originalPrice: product.originalPrice || 0,
          isNew: product.isNew || false,
          isFeatured: product.isFeatured || false,
          visibleOnHome: product.visibleOnHome !== false,
          visibleOnArticle: product.visibleOnArticle !== false,
          allowIndex: product.allowIndex === true,
          material: product.material || '',
          shirtType: normalizeShirtType(product.shirtType, product.category),
          productLine: product.productLine || '',
          collarType: product.collarType || '',
          displayOrder: product.displayOrder ?? 0,
          rating: product.rating ?? 0,
          reviewCount: product.reviewCount ?? 0,
          colors: allImages.map((img, idx) => ({
            name: img.name || `Màu ${idx + 1}`,
            hex: img.color1 || '#000000',
            hex2: img.color2 || '',
            image: img.src || '',
          })),
          gallery: product.gallery || [],
          recentCustomers: product.featuredConfig?.recentCustomers || product.recentCustomers || '',
          faqs: Array.isArray(product.faqs)
            ? product.faqs.map((faq) => ({
              question: faq.question || '',
              answer: faq.answer || '',
            }))
            : [],
        },
      });

      const rawCust = product.featuredConfig?.recentCustomers || product.recentCustomers || '';
      const initialPairs = parseCustomerPairs(rawCust);
      setCustomerPairs(initialPairs.length > 0 ? initialPairs : [{ name: '', link: '' }]);

      setImages(
        allImages.length > 0
          ? allImages
          : [{ src: '', name: '', color1: '#000000', color2: '', preview: '' }]
      );
      setPriceType((product.price === 0 || !product.price) ? 'contact' : 'numeric');
      setIsSlugLocked(false);
      setOriginalSlug(product.slug || '');
    } catch (err) {
      console.error('Error fetching product:', err);
      setErrors((prev) => [...prev, 'Không thể tải sản phẩm']);
      toast.error('Không thể tải sản phẩm');
    }
  }, [id]);

  useEffect(() => {
    if (id) fetchProduct();
  }, [id, fetchProduct]);

  useEffect(() => {
    if (!router.isReady || id) return;
    dispatch({ type: 'UPDATE_FIELD', field: 'reviewCount', value: 0 });
  }, [router.isReady, id]);

  // Handle name change
  const handleNameChange = (e) => {
    const name = e.target.value;
    dispatch({ type: 'UPDATE_FIELD', field: 'name', value: name });
    if (isSlugLocked) {
      dispatch({ type: 'UPDATE_FIELD', field: 'slug', value: generateSlug(name) });
    }
  };

  // Handle slug change — auto-unlock khi user tự gõ
  const handleSlugChange = (e) => {
    if (isSlugLocked) setIsSlugLocked(false);
    dispatch({ type: 'UPDATE_FIELD', field: 'slug', value: generateSlug(e.target.value) });
  };

  const handleToggleSlugLock = () => {
    const shouldAutoGenerate = !isSlugLocked;
    setIsSlugLocked(shouldAutoGenerate);
    if (shouldAutoGenerate) {
      dispatch({ type: 'UPDATE_FIELD', field: 'slug', value: generateSlug(formData.name) });
    }
  };

  // Handle maSanPham change
  const handleMaSanPhamChange = (e) => {
    dispatch({ type: 'UPDATE_FIELD', field: 'maSanPham', value: e.target.value });
  };

  // Handle description change
  const handleDescriptionChange = (e) => {
    dispatch({ type: 'UPDATE_FIELD', field: 'description', value: e.target.value });
  };

  // Handle content change
  const handleContentChange = (content) => {
    const sanitizedContent = typeof content === 'string' ? content : '';
    dispatch({ type: 'UPDATE_FIELD', field: 'content', value: sanitizedContent });
  };

  // Dùng Gemini AI tạo mô tả sản phẩm dựa trên các dữ liệu đang nhập
  const handleGenerateAiDescription = async () => {
    if (!formData.name?.trim()) {
      toast.warning('Vui lòng nhập Tên sản phẩm trước khi tạo mô tả bằng Gemini AI!');
      return;
    }

    setIsGeneratingDesc(true);
    try {
      const activeColors = images
        .map((img) => img.name)
        .filter((n) => n && !n.startsWith('Màu '));

      const { data } = await axios.post('/api/ai/generate', {
        type: 'product_description',
        maSanPham: formData.maSanPham,
        productName: formData.name,
        category: formData.categoryNameVN || formData.category,
        material: formData.material,
        productLine: formData.productLine,
        collarType: formData.collarType,
        shirtType: formData.shirtType,
        colors: activeColors,
        content: formData.content,
      });

      if (data?.description) {
        dispatch({ type: 'UPDATE_FIELD', field: 'description', value: data.description });
        toast.success('Đã tạo mô tả sản phẩm bằng Gemini AI thành công!');
      }
    } catch (err) {
      console.error('Lỗi tạo mô tả bằng AI:', err);
      toast.error(err.response?.data?.error || 'Không thể tạo mô tả bằng Gemini AI. Vui lòng thử lại!');
    } finally {
      setIsGeneratingDesc(false);
    }
  };

  // Chèn khung 5 mục H2 chuẩn vào Nội dung chi tiết để người dùng điền nhanh
  const handleInsertContentTemplate = () => {
    const existingText = (formData.content || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (
      existingText.length > 0 &&
      !window.confirm('Nội dung hiện tại đã có chữ. Bạn có muốn thay thế bằng khung 5 mục H2 chuẩn không?')
    ) {
      return;
    }

    const activeColors = images
      .map((img) => img.name)
      .filter((n) => n && !n.startsWith('Màu '));

    const validCustomers = customerPairs.filter((p) => p && p.name && p.name.trim());
    const customerTemplateLine =
      validCustomers.length > 0
        ? validCustomers
            .map((p) =>
              p.link && p.link.trim()
                ? `<a href="${p.link.trim()}">${p.name.trim()}</a>`
                : p.name.trim()
            )
            .join(', ')
        : '2–3 câu về khách hàng đã may mẫu này, kèm link sang case study.';

    const templateHtml = [
      '<h2>Mẫu này dành cho ai</h2>',
      '<p>Ngành, vị trí, môi trường làm việc...</p>',
      '<h2>Vải</h2>',
      `<p>${formData.material ? `Tên vải: ${formData.material}. ` : 'Tên vải, '}thành phần, lý do chọn. Chỉ ghi thông số đã xác minh...</p>`,
      '<h2>Thiết kế</h2>',
      '<p>Kiểu cổ, form, tay, túi, nẹp, vị trí logo...</p>',
      '<h2>Màu và size</h2>',
      `<p>${activeColors.length > 0 ? `Màu cụ thể: ${activeColors.join(', ')}. ` : 'Tên màu cụ thể, '}size S–3XL, may đo riêng...</p>`,
      '<h2>Khách hàng đã may mẫu này</h2>',
      `<p>${customerTemplateLine}</p>`,
    ].join('');

    dispatch({ type: 'UPDATE_FIELD', field: 'content', value: templateHtml });
    toast.info('Đã chèn khung 5 mục H2! Điền ý chính rồi bấm "Viết lại chi tiết bằng AI (400–600 chữ)".');
  };

  // Dùng Gemini AI viết lại nội dung chi tiết khoảng 400–600 chữ dựa trên 5 mục H2 đã điền
  const handleOptimizeSeoContent = async () => {
    const currentContent = (formData.content || '').trim();
    const strippedText = currentContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

    if (strippedText.length < 10) {
      toast.warning('Vui lòng điền các ý chính ở 5 mục H2 trong Nội dung chi tiết trước khi để AI viết lại!');
      return;
    }

    setIsOptimizingContent(true);
    try {
      const activeColors = images
        .map((img) => img.name)
        .filter((n) => n && !n.startsWith('Màu '));

      const validCustomers = customerPairs
        .filter((p) => p && p.name && p.name.trim())
        .map((p) => ({ name: p.name.trim(), link: p.link?.trim() || '' }));

      const { data } = await axios.post('/api/ai/generate', {
        type: 'product_seo_content',
        content: currentContent,
        maSanPham: formData.maSanPham,
        productName: formData.name,
        category: formData.categoryNameVN || formData.category,
        material: formData.material,
        productLine: formData.productLine,
        collarType: formData.collarType,
        shirtType: formData.shirtType,
        colors: activeColors,
        customers: validCustomers,
        description: formData.description,
      });

      if (data?.content) {
        dispatch({ type: 'UPDATE_FIELD', field: 'content', value: data.content });
        const words = countProductContentWords(data.content);
        toast.success(`Đã viết lại nội dung chi tiết bằng Gemini AI (${words} chữ)!`);
      }
    } catch (err) {
      console.error('Lỗi viết lại nội dung bằng AI:', err);
      toast.error(err.response?.data?.error || 'Không thể viết lại nội dung chi tiết. Vui lòng thử lại!');
    } finally {
      setIsOptimizingContent(false);
    }
  };

  // Dùng AI tạo tên màu cho một hình ảnh dựa theo mã màu (color1, color2) đã chọn
  const handleGenerateColorName = async (index) => {
    const targetImg = images[index];
    if (!targetImg) return;

    const color1 = targetImg.color1 || '#000000';
    const color2 = targetImg.color2 || '';

    setNamingColorIndex(index);
    try {
      const { data } = await axios.post('/api/ai/generate', {
        type: 'color_name',
        color1,
        color2,
      });

      if (data?.name) {
        handleColorNameChange(index, data.name);
        toast.success(`Đã tạo tên màu: "${data.name}"`);
      }
    } catch (err) {
      console.error('Lỗi tạo tên màu bằng AI:', err);
      toast.error(err.response?.data?.error || 'Không thể tạo tên màu bằng AI. Vui lòng thử lại!');
    } finally {
      setNamingColorIndex(null);
    }
  };

  // Dùng AI đặt tên màu cho toàn bộ ảnh trong bảng màu
  const handleBatchGenerateColorNames = async () => {
    if (!images || images.length === 0) {
      toast.warning('Chưa có ảnh nào để đặt tên màu!');
      return;
    }

    setIsBatchNamingColors(true);
    try {
      const colorItems = images.map((img, idx) => ({
        id: idx,
        color1: img.color1 || '#000000',
        color2: img.color2 || '',
      }));

      const { data } = await axios.post('/api/ai/generate', {
        type: 'color_name',
        colors: colorItems,
      });

      if (data?.results && Array.isArray(data.results)) {
        const resultsMap = new Map();
        data.results.forEach((r) => resultsMap.set(Number(r.id), r.name));

        setImages((prev) =>
          prev.map((img, idx) => ({
            ...img,
            name: resultsMap.get(idx) || img.name,
          }))
        );

        toast.success(`Đã tự động đặt tên màu AI cho ${data.results.length} hình ảnh!`);
      }
    } catch (err) {
      console.error('Lỗi đặt tên màu hàng loạt bằng AI:', err);
      toast.error(err.response?.data?.error || 'Không thể tạo tên màu tự động. Vui lòng thử lại!');
    } finally {
      setIsBatchNamingColors(false);
    }
  };

  // Dùng Gemini AI tạo danh sách câu hỏi thường gặp (FAQ) cho sản phẩm
  const handleGenerateAiFaqs = async () => {
    if (!formData.name?.trim()) {
      toast.warning('Vui lòng nhập Tên sản phẩm trước khi tạo FAQ bằng Gemini AI!');
      return;
    }

    setIsGeneratingFaqs(true);
    try {
      const activeColors = images
        .map((img) => img.name)
        .filter((n) => n && !n.startsWith('Màu '));

      const { data } = await axios.post('/api/ai/generate', {
        type: 'product_faqs',
        maSanPham: formData.maSanPham,
        productName: formData.name,
        category: formData.categoryNameVN || formData.category,
        material: formData.material,
        productLine: formData.productLine,
        collarType: formData.collarType,
        shirtType: formData.shirtType,
        colors: activeColors,
        description: formData.description,
        content: formData.content,
      });

      if (data?.faqs && Array.isArray(data.faqs) && data.faqs.length > 0) {
        dispatch({
          type: 'SET_FAQS',
          faqs: data.faqs,
        });
        toast.success(`Đã tạo ${data.faqs.length} câu hỏi thường gặp bằng Gemini AI thành công!`);
      }
    } catch (err) {
      console.error('Lỗi tạo FAQ bằng AI:', err);
      toast.error(err.response?.data?.error || 'Không thể tạo FAQ bằng Gemini AI. Vui lòng thử lại!');
    } finally {
      setIsGeneratingFaqs(false);
    }
  };

  // Handle category change
  const handleCategoryChange = (e) => {
    const selectedKey = e.target.value;
    const selectedCategory = categories.find((cat) => (cat.key || cat.category) === selectedKey);
    dispatch({
      type: 'UPDATE_FIELD',
      field: 'category',
      value: selectedCategory ? selectedCategory.category : '',
    });
    dispatch({
      type: 'UPDATE_FIELD',
      field: 'categoryNameVN',
      value: selectedCategory ? selectedCategory.categoryNameVN : '',
    });
    dispatch({
      type: 'UPDATE_FIELD',
      field: 'productLine',
      value: selectedCategory ? (selectedCategory.productLine || '') : '',
    });
    dispatch({
      type: 'UPDATE_FIELD',
      field: 'shirtType',
      value: selectedCategory ? (shirtTypeByCategory[selectedCategory.category] || formData.shirtType) : '',
    });
    // Danh mục thay đổi thì kiểu cổ cũ (nếu có) không còn hợp lệ
    dispatch({ type: 'UPDATE_FIELD', field: 'collarType', value: '' });
  };

  // Handle dòng sản phẩm change
  const handleProductLineChange = (e) => {
    dispatch({ type: 'UPDATE_FIELD', field: 'productLine', value: e.target.value });
    dispatch({ type: 'UPDATE_FIELD', field: 'collarType', value: '' });
  };

  // Handle kiểu cổ change
  const handleCollarTypeChange = (e) => {
    dispatch({ type: 'UPDATE_FIELD', field: 'collarType', value: e.target.value });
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

  const isR2MultiTarget =
    r2ModalState.target?.type === 'additional-add' ||
    r2ModalState.target?.type === 'gallery-add';

  const handleR2SelectSingle = (result) => {
    const url = result?.src;
    const target = r2ModalState.target;
    if (!url || !target) return;

    if (target.type === 'main') {
      setImages((prev) => {
        if (!prev.length) {
          return [{ src: url, preview: url, name: '', color1: '#000000', color2: '' }];
        }
        const next = [...prev];
        next[0] = { ...next[0], src: url, preview: url };
        return next;
      });
    } else if (target.type === 'additional-replace') {
      setImages((prev) =>
        prev.map((img, i) => (i === target.index ? { ...img, src: url, preview: url } : img))
      );
    } else if (target.type === 'additional-add') {
      setImages((prev) => {
        const base = prev.length > 0 ? prev : [{ src: '', preview: '', name: '', color1: '#000000', color2: '' }];
        return [
          ...base,
          { src: url, preview: url, color1: '#000000', color2: '', name: `Màu ${base.length + 1}` },
        ];
      });
    } else if (target.type === 'gallery-replace') {
      const nextGallery = formData.gallery.map((item, i) =>
        i === target.index ? { ...item, src: url } : item
      );
      dispatch({ type: 'SET_GALLERY', gallery: nextGallery });
    } else if (target.type === 'gallery-add') {
      const nextGallery = [
        ...formData.gallery,
        { src: url, width: 3, height: 4, aspectRatio: 'portrait' },
      ];
      dispatch({ type: 'SET_GALLERY', gallery: nextGallery });
    }
  };

  const handleR2SelectMultiple = (results) => {
    const validUrls = (results || []).map((r) => r?.src).filter(Boolean);
    const target = r2ModalState.target;
    if (validUrls.length === 0 || !target) return;

    if (target.type === 'additional-add') {
      setImages((prev) => {
        const base = prev.length > 0 ? prev : [{ src: '', preview: '', name: '', color1: '#000000', color2: '' }];
        const newItems = validUrls.map((url, idx) => ({
          src: url,
          preview: url,
          color1: '#000000',
          color2: '',
          name: `Màu ${base.length + idx + 1}`,
        }));
        return [...base, ...newItems];
      });
    } else if (target.type === 'gallery-add') {
      const newGalleryItems = validUrls.map((url) => ({
        src: url,
        width: 3,
        height: 4,
        aspectRatio: 'portrait',
      }));
      dispatch({ type: 'SET_GALLERY', gallery: [...formData.gallery, ...newGalleryItems] });
    } else {
      handleR2SelectSingle({ src: validUrls[0] });
    }
  };

  // Kéo thả file trực tiếp vào vùng ảnh -> mở R2 Upload với file đã chọn
  const handleZoneDrop = (e, target) => {
    e.preventDefault();
    setDragZone(null);
    const droppedFiles = Array.from(e.dataTransfer?.files || []).filter((f) =>
      f.type.startsWith('image/')
    );
    if (droppedFiles.length === 0) {
      toast.warning('Vui lòng kéo thả file định dạng ảnh (JPG, PNG, WEBP...)');
      return;
    }
    const isMulti = target.type === 'additional-add' || target.type === 'gallery-add';
    openR2Modal(target, 'upload', isMulti ? droppedFiles : [droppedFiles[0]]);
  };

  // Check slug availability
  const checkSlug = async (slug, productId = null) => {
    try {
      const response = await axios.post('/api/products', { action: 'checkSlug', slug, id: productId });
      return response.data.status === 'success';
    } catch (error) {
      console.error('Error checking slug:', error.response?.data || error.message);
      setErrors((prev) => [...prev, 'Không thể kiểm tra slug']);
      toast.error('Không thể kiểm tra slug');
      return false;
    }
  };

  // Reset form
  const resetForm = () => {
    dispatch({ type: 'RESET' });
    images.forEach((img) => {
      if (img.preview && typeof img.preview === 'string' && img.preview.startsWith('blob:')) {
        URL.revokeObjectURL(img.preview);
      }
    });
    setImages([{ src: '', name: '', color1: '#000000', color2: '', preview: '' }]);
    setShowMainLinkInput(false);
    setCustomerPairs([{ name: '', link: '' }]);
    setPriceType('numeric');
    setIsSlugLocked(true);
    setOriginalSlug('');
    setErrors([]);
    setNewProductId(null);
    dispatch({ type: 'UPDATE_FIELD', field: 'reviewCount', value: 0 });
    dispatch({ type: 'SET_GALLERY', gallery: [] });
    dispatch({ type: 'SET_FAQS', faqs: [] });
  };

  // Handle image removal
  const handleRemoveImage = (index) => {
    const img = images[index];
    if (img?.preview && typeof img.preview === 'string' && img.preview.startsWith('blob:')) {
      URL.revokeObjectURL(img.preview);
    }
    if (index === 0) {
      setImages((prev) => {
        const next = [...prev];
        if (next[0]) {
          next[0] = { ...next[0], src: '', preview: '' };
        }
        return next;
      });
      return;
    }
    setImages(images.filter((_, i) => i !== index));
  };

  const handleImageUrlChange = (index, url) => {
    const newImages = [...images];
    if (!newImages[index]) {
      newImages[index] = { src: '', name: '', color1: '#000000', color2: '' };
    }
    newImages[index] = { ...newImages[index], src: url, preview: url };
    setImages(newImages);
  };

  const handleToggleImageLink = (index) => {
    setImages((prev) =>
      prev.map((img, i) => (i === index ? { ...img, showLink: !img.showLink } : img))
    );
  };

  const handleAddImageInput = () => {
    setImages((prev) => {
      const base = prev.length > 0 ? prev : [{ src: '', name: '', color1: '#000000', color2: '', preview: '' }];
      return [...base, { src: '', name: '', color1: '#000000', color2: '', preview: '', showLink: true }];
    });
  };

  const handleColorChange = (index, colorKey, value) => {
    setImages((prev) => {
      const newImages = [...prev];
      if (newImages[index]) {
        newImages[index] = { ...newImages[index], [colorKey]: value };
      }
      return newImages;
    });
  };

  // Handle color name change
  const handleColorNameChange = (index, value) => {
    setImages((prev) =>
      prev.map((img, i) => (i === index ? { ...img, name: value } : img))
    );
  };

  // Handle EyeDropper color pick — opens canvas modal
  const handleEyeDropper = (index, colorKey) => {
    const imgSrc = images[index]?.src || images[index]?.preview;
    if (!imgSrc) {
      toast.error('Vui lòng thêm ảnh trước khi hút màu.');
      return;
    }
    setEyeDropperState({ open: true, index, colorKey, hoveredColor: null });
  };

  // Draw image on canvas when eyedropper modal opens (auto-fallback via /api/image/proxy nếu gặp CORS)
  useEffect(() => {
    if (!eyeDropperState.open) return;
    const canvas = eyeDropperCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const imgSrc = images[eyeDropperState.index]?.src || images[eyeDropperState.index]?.preview;
    if (!imgSrc) return;

    let cancelled = false;
    const drawToCanvas = (srcUrl, allowProxyFallback) => {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        const maxW = 600, maxH = 500;
        let w = img.naturalWidth, h = img.naturalHeight;
        const ratio = Math.min(maxW / w, maxH / h, 1);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0, w, h);
        eyeDropperImgRef.current = img;
      };
      img.onerror = () => {
        if (cancelled) return;
        if (allowProxyFallback && /^https?:\/\//i.test(srcUrl)) {
          drawToCanvas(`/api/image/proxy?url=${encodeURIComponent(srcUrl)}`, false);
          return;
        }
        toast.error('Không thể tải ảnh để hút màu. Kiểm tra URL ảnh.');
        setEyeDropperState({ open: false, index: null, colorKey: null, hoveredColor: null });
      };
      img.src = srcUrl;
    };

    drawToCanvas(imgSrc, true);
    return () => {
      cancelled = true;
    };
  }, [eyeDropperState.open, eyeDropperState.index, images]);

  // Get color from canvas at position
  const getCanvasColor = (e) => {
    const canvas = eyeDropperCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = Math.round(e.clientX - rect.left);
    const y = Math.round(e.clientY - rect.top);
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return null;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    const hex = '#' + [pixel[0], pixel[1], pixel[2]].map(v => v.toString(16).padStart(2, '0')).join('');
    return hex;
  };

  const handleCanvasMouseMove = (e) => {
    const color = getCanvasColor(e);
    if (color) {
      setEyeDropperState(prev => ({ ...prev, hoveredColor: color }));
    }
  };

  const handleCanvasClick = (e) => {
    const color = getCanvasColor(e);
    if (color && eyeDropperState.index !== null && eyeDropperState.colorKey) {
      handleColorChange(eyeDropperState.index, eyeDropperState.colorKey, color);
      setEyeDropperState({ open: false, index: null, colorKey: null, hoveredColor: null });
      toast.success(`Đã chọn màu ${color}`);
    }
  };

  // Gallery Helpers
  const handleGalleryImageUrlChange = (index, url) => {
    const newGallery = formData.gallery.map((item, i) =>
      i === index ? { ...item, src: url } : item
    );
    dispatch({ type: 'SET_GALLERY', gallery: newGallery });
  };

  const handleGalleryAspectRatioChange = (index, ratio) => {
    const newGallery = formData.gallery.map((item, i) => {
      if (i === index) {
        // Map: landscape-3-4=4:3, square=1:1, portrait=3:4, landscape(legacy)=4:3
        const ratioMap = { 'landscape-3-4': [4, 3], 'square': [1, 1], 'portrait': [3, 4], 'landscape': [4, 3] };
        const [w, h] = ratioMap[ratio] || [4, 3];
        return { ...item, aspectRatio: ratio, width: w, height: h };
      }
      return item;
    });
    dispatch({ type: 'SET_GALLERY', gallery: newGallery });
  };

  const handleGalleryWidthChange = (index, w) => {
    const newGallery = formData.gallery.map((item, i) =>
      i === index ? { ...item, width: Number(w) || 0 } : item
    );
    dispatch({ type: 'SET_GALLERY', gallery: newGallery });
  };

  const handleGalleryHeightChange = (index, h) => {
    const newGallery = formData.gallery.map((item, i) =>
      i === index ? { ...item, height: Number(h) || 0 } : item
    );
    dispatch({ type: 'SET_GALLERY', gallery: newGallery });
  };

  const handleRemoveGalleryItem = (index) => {
    const newGallery = formData.gallery.filter((_, i) => i !== index);
    dispatch({ type: 'SET_GALLERY', gallery: newGallery });
  };

  const handleAddGalleryItem = () => {
    const newItem = { src: '', width: 3, height: 4, aspectRatio: 'portrait', showLink: true };
    const newGallery = [...formData.gallery, newItem];
    dispatch({ type: 'SET_GALLERY', gallery: newGallery });
  };

  const handleToggleGalleryLink = (index) => {
    const newGallery = formData.gallery.map((item, i) =>
      i === index ? { ...item, showLink: !item.showLink } : item
    );
    dispatch({ type: 'SET_GALLERY', gallery: newGallery });
  };

  const handleAddFaq = () => {
    dispatch({
      type: 'SET_FAQS',
      faqs: [...(formData.faqs || []), { question: '', answer: '' }],
    });
  };

  const handleUpdateFaq = (index, field, value) => {
    dispatch({
      type: 'SET_FAQS',
      faqs: (formData.faqs || []).map((faq, i) =>
        i === index ? { ...faq, [field]: value } : faq
      ),
    });
  };

  const handleRemoveFaq = (index) => {
    dispatch({
      type: 'SET_FAQS',
      faqs: (formData.faqs || []).filter((_, i) => i !== index),
    });
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors([]);
    setIsSubmitting(true);

    try {
      // Client-side validation
      if (!formData.name) {
        setErrors((prev) => [...prev, 'Tên sản phẩm là bắt buộc']);
        toast.error('Tên sản phẩm là bắt buộc');
        setIsSubmitting(false);
        return;
      }
      if (!formData.maSanPham) {
        setErrors((prev) => [...prev, 'Mã sản phẩm là bắt buộc']);
        toast.error('Mã sản phẩm là bắt buộc');
        setIsSubmitting(false);
        return;
      }
      if (!/^[A-Za-z0-9_-]+$/.test(formData.maSanPham)) {
        setErrors((prev) => [...prev, 'Mã sản phẩm chỉ được chứa chữ cái, số, dấu gạch dưới hoặc gạch ngang']);
        toast.error('Mã sản phẩm chỉ được chứa chữ cái, số, dấu gạch dưới hoặc gạch ngang');
        setIsSubmitting(false);
        return;
      }
      const normalizedSlug = generateSlug(formData.slug || formData.name);
      if (!normalizedSlug) {
        setErrors((prev) => [...prev, 'Đường dẫn tĩnh là bắt buộc']);
        toast.error('Đường dẫn tĩnh là bắt buộc');
        setIsSubmitting(false);
        return;
      }
      if (normalizedSlug !== formData.slug) {
        dispatch({ type: 'UPDATE_FIELD', field: 'slug', value: normalizedSlug });
      }
      if (!formData.category) {
        setErrors((prev) => [...prev, 'Danh mục là bắt buộc']);
        toast.error('Danh mục là bắt buộc');
        setIsSubmitting(false);
        return;
      }
      if (!formData.categoryNameVN) {
        setErrors((prev) => [...prev, 'Tên danh mục là bắt buộc']);
        toast.error('Tên danh mục là bắt buộc');
        setIsSubmitting(false);
        return;
      }
      if (!formData.description?.trim()) {
        setErrors((prev) => [...prev, 'Mô tả là bắt buộc']);
        toast.error('Mô tả là bắt buộc');
        setIsSubmitting(false);
        return;
      }
      const validImages = images.filter(img => img.src && img.src.trim() !== '');
      if (validImages.length === 0) {
        setErrors((prev) => [...prev, 'Vui lòng chọn hoặc tải lên ít nhất một ảnh sản phẩm hợp lệ']);
        toast.error('Vui lòng chọn hoặc tải lên ít nhất một ảnh sản phẩm hợp lệ');
        setIsSubmitting(false);
        return;
      }
      if (formData.price < 0 || formData.originalPrice < 0) {
        setErrors((prev) => [...prev, 'Giá không được âm']);
        toast.error('Giá không được âm');
        setIsSubmitting(false);
        return;
      }
      if (formData.rating < 0 || formData.rating > 5) {
        setErrors((prev) => [...prev, 'Đánh giá phải từ 0 đến 5']);
        toast.error('Đánh giá phải từ 0 đến 5');
        setIsSubmitting(false);
        return;
      }
      if (formData.reviewCount < 0) {
        setErrors((prev) => [...prev, 'Số lượng đánh giá không được âm']);
        toast.error('Số lượng đánh giá không được âm');
        setIsSubmitting(false);
        return;
      }

      // Ensure all valid images are uploaded
      const uploadedUrls = validImages.map((img) => img.src).filter(Boolean);
      if (uploadedUrls.length !== validImages.length) {
        setErrors((prev) => [...prev, 'Vui lòng chờ tất cả ảnh được tải lên']);
        toast.error('Vui lòng chờ tất cả ảnh được tải lên');
        setIsSubmitting(false);
        return;
      }

      // Construct product data
      const validFaqs = (formData.faqs || []).filter(
        (faq) => faq.question?.trim() && faq.answer?.trim()
      );

      const productData = {
        name: formData.name,
        maSanPham: formData.maSanPham,
        slug: normalizedSlug,
        content: formData.content,
        description: formData.description.trim(),
        category: formData.category,
        categoryNameVN: formData.categoryNameVN,
        shirtType: formData.shirtType,
        productLine: formData.productLine,
        collarType: formData.collarType,
        displayOrder: formData.displayOrder,
        price: formData.price,
        originalPrice: formData.originalPrice,
        isNew: formData.isNew,
        material: formData.material,
        isFeatured: formData.isFeatured,
        visibleOnHome: formData.visibleOnHome,
        visibleOnArticle: formData.visibleOnArticle,
        allowIndex: Boolean(formData.allowIndex),
        rating: formData.rating,
        reviewCount: formData.reviewCount,
        image: validImages[0]?.src || '', // Main image (required field)
        colors: validImages.map((img, idx) => ({
          name: img.name || `Màu ${idx + 1}`,
          hex: img.color1 || '#000000',
          ...(img.color2 ? { hex2: img.color2 } : {}),
          image: img.src,
        })),
        gallery: formData.gallery
          .filter((img) => img.src && img.src.trim() !== '')
          .map(({ showLink, ...rest }) => rest),
        recentCustomers: serializeCustomerPairs(customerPairs),
        featuredConfig: {
          ...(formData.featuredConfig || {}),
          recentCustomers: serializeCustomerPairs(customerPairs),
        },
        faqs: validFaqs.map((faq) => ({
          question: faq.question.trim(),
          answer: faq.answer.trim(),
        })),
      };

      console.log('Sending productData:', productData);

      // Validate slug
      let isSlugValid = true;
      if (!id || normalizedSlug !== originalSlug) {
        isSlugValid = await checkSlug(normalizedSlug, id);
        if (!isSlugValid) {
          setErrors((prev) => [...prev, 'Slug đã tồn tại, vui lòng chọn slug khác']);
          toast.error('Slug đã tồn tại, vui lòng chọn slug khác');
          setIsSubmitting(false);
          return;
        }
      }

      // Submit to backend
      if (id) {
        await axios.put(`/api/products?id=${id}`, productData);
        toast.success('Sản phẩm đã được cập nhật thành công!', {
          position: 'top-right',
          autoClose: 3000,
        });
        router.push('/dashboard/san-pham');
      } else {
        const response = await axios.post('/api/products', productData);
        if (response.data.status === 'success') {
          setNewProductId(response.data.product.id);
          toast.success(`Sản phẩm đã được thêm thành công! Mã sản phẩm (ID): ${response.data.product.id}, Mã sản phẩm: ${response.data.product.maSanPham}`, {
            position: 'top-right',
            autoClose: 3000,
          });
          resetForm();
        } else {
          throw new Error(response.data.err || 'Không thể tạo sản phẩm');
        }
      }
    } catch (error) {
      console.error('API error:', error.response?.data || error.message);
      const errorMessage = error.response?.data?.err || error.response?.data?.message || 'Không thể lưu sản phẩm.';
      if (errorMessage.includes('maSanPham')) {
        setErrors((prev) => [...prev, 'Mã sản phẩm đã tồn tại, vui lòng chọn mã khác']);
        toast.error('Mã sản phẩm đã tồn tại');
      } else if (errorMessage.includes('slug')) {
        setErrors((prev) => [...prev, 'Slug đã tồn tại, vui lòng chọn slug khác']);
        toast.error('Slug đã tồn tại');
      } else {
        setErrors((prev) => [...prev, errorMessage]);
        toast.error(errorMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const productLineOptions = getProductLineOptions(formData.category);
  const collarTypeOptions = getCollarTypeOptions(formData.category, formData.productLine);

  return (
    <AdminLayout title={id ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={styles.titleSection}>
            <Database className={styles.titleIcon} />
            <h2 className={styles.title}>
              {id ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}
            </h2>
          </div>
        </div>

        {errors.length > 0 && (
          <div className={styles.errorContainer}>
            {errors.map((error, idx) => (
              <div key={idx} className={styles.errorItem}>
                <AlertCircle className={styles.errorIcon} />
                {error}
              </div>
            ))}
          </div>
        )}

        {newProductId && !id && (
          <div className={styles.successContainer}>
            Sản phẩm đã được tạo với mã sản phẩm (ID): <strong>{newProductId}</strong>, mã sản phẩm: <strong>{formData.maSanPham}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formSection}>
            <h3 className={styles.sectionTitle}>
              <FileText className={styles.sectionIcon} />
              Thông tin cơ bản
            </h3>

            {id && (
              <div className={styles.formGroup}>
                <label className={styles.label}>Mã sản phẩm (ID)</label>
                <input
                  type="text"
                  value={formData.id || ''}
                  readOnly
                  className={`${styles.input} ${styles.disabled}`}
                  aria-label="Mã sản phẩm (ID)"
                />
              </div>
            )}

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label className={styles.label}>
                  Mã sản phẩm <span className={styles.required}>*</span>
                </label>
                <input
                  type="text"
                  value={formData.maSanPham}
                  onChange={handleMaSanPhamChange}
                  className={styles.input}
                  required
                  placeholder="Ví dụ: SP001"
                  aria-label="Mã sản phẩm"
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>
                  Tên sản phẩm <span className={styles.required}>*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={handleNameChange}
                  className={styles.input}
                  required
                  aria-label="Tên sản phẩm"
                />
                <SeoCharCounter kind="title" value={formData.name} suffix={PRODUCT_TITLE_SUFFIX} />
              </div>
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label className={styles.label}>
                  Đường dẫn tĩnh (Slug) <span className={styles.required}>*</span>
                </label>
                <div className={styles.slugInputWrapper}>
                  <div className={styles.slugInputContainer}>
                    <input
                      type="text"
                      value={formData.slug}
                      onChange={handleSlugChange}
                      className={styles.input}
                      required
                      placeholder="ten-san-pham"
                      aria-label="Slug sản phẩm"
                    />
                    <button
                      type="button"
                      onClick={handleToggleSlugLock}
                      className={styles.lockButton}
                      title={isSlugLocked ? "Đang tự động theo tên - Click để chỉnh sửa thủ công" : "Đang chỉnh sửa thủ công - Click để tự động theo tên"}
                      aria-label={isSlugLocked ? "Tắt tự động tạo đường dẫn tĩnh" : "Tạo đường dẫn tĩnh theo tên sản phẩm"}
                    >
                      {isSlugLocked ? <Lock size={16} /> : <Unlock size={16} />}
                    </button>
                  </div>
                  <div className={styles.slugPreview}>
                    <LinkIcon size={14} className={styles.previewIcon} />
                    <span className={styles.previewText}>
                      https://dongphucunivi.com/san-pham/{formData.slug || '...'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.formGroup}>
              <div className={styles.fieldHeaderRow}>
                <label className={styles.label}>
                  Mô tả <span className={styles.required}>*</span>
                </label>
                <button
                  type="button"
                  onClick={handleGenerateAiDescription}
                  disabled={isGeneratingDesc}
                  className={styles.aiActionBtn}
                  title="Dùng Gemini AI tạo mô tả ngắn dựa theo các dữ liệu sản phẩm đang nhập"
                >
                  {isGeneratingDesc ? (
                    <>
                      <Loader2 size={13} className={styles.spin} />
                      Đang tạo mô tả...
                    </>
                  ) : (
                    <>
                      <Sparkles size={13} />
                      Tạo mô tả bằng AI
                    </>
                  )}
                </button>
              </div>
              <textarea
                value={formData.description}
                onChange={handleDescriptionChange}
                className={styles.textarea}
                rows={3}
                placeholder="Nhập mô tả sản phẩm hoặc bấm 'Tạo mô tả bằng AI' để tự động tạo"
                required
                aria-label="Mô tả sản phẩm"
              />
              <SeoCharCounter kind="meta" value={formData.description} />
            </div>
          </div>

          <div className={styles.formSection}>
            <div className={styles.sectionHeaderRow}>
              <h3 className={styles.sectionTitle}>
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                <Image className={styles.sectionIcon} />
                Hình ảnh sản phẩm
              </h3>
              <button
                type="button"
                onClick={handleBatchGenerateColorNames}
                disabled={isBatchNamingColors}
                className={styles.aiActionBtnSecondary}
                title="Dùng Gemini AI tự động đặt tên màu cho tất cả ảnh dựa trên bảng màu đã chọn"
              >
                {isBatchNamingColors ? (
                  <>
                    <Loader2 size={13} className={styles.spin} />
                    Đang tạo tên màu...
                  </>
                ) : (
                  <>
                    <Sparkles size={13} />
                    Tạo tên màu AI cho tất cả
                  </>
                )}
              </button>
            </div>

            <div className={styles.imageInputContainer}>
              {/* ── ẢNH CHÍNH (R2 ưu tiên, dán link là tùy chọn phụ) ── */}
              <div className={styles.imageInputSection}>
                <div className={styles.subSectionHeader}>
                  <label className={styles.label}>
                    Ảnh chính <span className={styles.required}>*</span>
                  </label>
                  <span className={styles.r2Badge}>Cloudflare R2</span>
                </div>

                <div
                  className={`${styles.mainImageCard} ${dragZone === 'main' ? styles.dropzoneActive : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragZone('main');
                  }}
                  onDragLeave={() => setDragZone((prev) => (prev === 'main' ? null : prev))}
                  onDrop={(e) => handleZoneDrop(e, { type: 'main' })}
                >
                  {images[0]?.src ? (
                    <div className={styles.mainImageTop}>
                      <div
                        className={styles.mainThumbBox}
                        onClick={() => openR2Modal({ type: 'main' }, 'manage')}
                        title="Bấm để đổi ảnh từ kho R2"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={images[0].src}
                          alt="Ảnh chính"
                          className={styles.thumbnailImage}
                        />
                      </div>

                      <div className={styles.mainImageControls}>
                        <div className={styles.imageSourceMeta}>
                          <span className={styles.imageSourceName} title={images[0].src}>
                            {getShortImageLabel(images[0].src)}
                          </span>
                        </div>

                        <div className={styles.r2ActionRow}>
                          <button
                            type="button"
                            onClick={() => openR2Modal({ type: 'main' }, 'manage')}
                            className={styles.r2SecondaryBtn}
                            title="Chọn ảnh có sẵn trên Cloudflare R2"
                          >
                            <FolderOpen size={14} />
                            Chọn từ R2
                          </button>
                          <button
                            type="button"
                            onClick={() => openR2Modal({ type: 'main' }, 'upload')}
                            className={styles.r2PrimaryBtn}
                            title="Tải ảnh mới lên Cloudflare R2"
                          >
                            <Upload size={14} />
                            Tải ảnh lên R2
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowMainLinkInput((v) => !v)}
                            className={`${styles.linkToggleBtn} ${showMainLinkInput ? styles.linkToggleBtnActive : ''}`}
                            title="Tùy chọn phụ: Dán hoặc chỉnh sửa đường dẫn ảnh thủ công"
                          >
                            <LinkIcon size={13} />
                            {showMainLinkInput ? 'Ẩn link' : 'Dán link'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(0)}
                            className={styles.removeImageButton}
                            title="Xóa ảnh chính"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        {showMainLinkInput && (
                          <div className={styles.secondaryLinkRow}>
                            <input
                              type="text"
                              value={images[0]?.src || ''}
                              onChange={(e) => handleImageUrlChange(0, e.target.value)}
                              className={styles.input}
                              placeholder="Tùy chọn phụ: dán URL ảnh (VD: https://... hoặc /images/products/...)"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className={styles.r2EmptyDropzone}>
                      <div className={styles.r2DropzoneContent}>
                        <div className={styles.r2DropzoneIcon}>
                          <Upload size={22} />
                        </div>
                        <div>
                          <p className={styles.r2DropzoneTitle}>
                            Chọn ảnh chính từ Cloudflare R2 hoặc tải ảnh mới lên
                          </p>
                          <p className={styles.r2DropzoneHint}>
                            Kéo thả ảnh trực tiếp vào khung này (JPG, PNG, WEBP)
                          </p>
                        </div>
                      </div>

                      <div className={styles.r2ActionRow}>
                        <button
                          type="button"
                          onClick={() => openR2Modal({ type: 'main' }, 'upload')}
                          className={styles.r2PrimaryBtn}
                        >
                          <Upload size={14} />
                          Tải ảnh lên R2
                        </button>
                        <button
                          type="button"
                          onClick={() => openR2Modal({ type: 'main' }, 'manage')}
                          className={styles.r2SecondaryBtn}
                        >
                          <FolderOpen size={14} />
                          Chọn từ thư viện R2
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowMainLinkInput((v) => !v)}
                          className={`${styles.linkToggleBtn} ${showMainLinkInput ? styles.linkToggleBtnActive : ''}`}
                        >
                          <LinkIcon size={13} />
                          {showMainLinkInput ? 'Ẩn ô dán link' : 'Hoặc dán link ảnh'}
                        </button>
                      </div>

                      {showMainLinkInput && (
                        <div className={styles.secondaryLinkRow} style={{ width: '100%', marginTop: '0.5rem' }}>
                          <input
                            type="text"
                            value={images[0]?.src || ''}
                            onChange={(e) => handleImageUrlChange(0, e.target.value)}
                            className={styles.input}
                            placeholder="Tùy chọn phụ: dán URL ảnh (VD: https://... hoặc /images/products/product-1.jpg)"
                            autoFocus
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Thiết lập màu cho ảnh chính */}
                  <div className={styles.mainColorSection}>
                    <div className={styles.colorInputGroup}>
                      {/* Tên màu */}
                      <div className={styles.dualColorGroup}>
                        <span className={styles.colorLabel}>Tên màu</span>
                        <input
                          type="text"
                          value={images[0]?.name || ''}
                          onChange={(e) => handleColorNameChange(0, e.target.value)}
                          className={styles.colorNameInput}
                          placeholder="VD: Đen, Trắng..."
                          title="Tên màu hiển thị cho khách hàng"
                        />
                        <button
                          type="button"
                          onClick={() => handleGenerateColorName(0)}
                          disabled={namingColorIndex === 0}
                          className={styles.colorAiBtn}
                          title="Tạo tên màu theo bảng màu đã chọn bằng AI"
                        >
                          {namingColorIndex === 0 ? (
                            <Loader2 size={14} className={styles.spin} />
                          ) : (
                            <Sparkles size={14} />
                          )}
                        </button>
                      </div>

                      <div className={styles.dualColorGroup}>
                        <span className={styles.colorLabel}>Màu 1</span>
                        <input
                          type="color"
                          value={images[0]?.color1 || '#000000'}
                          onChange={(e) => handleColorChange(0, 'color1', e.target.value)}
                          className={styles.colorPicker}
                          title="Chọn màu 1"
                        />
                        <input
                          type="text"
                          value={images[0]?.color1 || '#000000'}
                          onChange={(e) => handleColorChange(0, 'color1', e.target.value)}
                          className={styles.hexInput}
                          placeholder="#000000"
                          pattern="^#[0-9A-Fa-f]{6}$"
                        />
                        <button
                          type="button"
                          onClick={() => handleEyeDropper(0, 'color1')}
                          className={styles.eyeDropperBtn}
                          title="Hút màu từ ảnh"
                        >
                          <Pipette size={16} />
                        </button>
                      </div>

                      {/* Màu 2 - tuỳ chọn */}
                      {images[0]?.color2 ? (
                        <div className={styles.dualColorGroup}>
                          <span className={styles.colorLabel}>Màu 2</span>
                          <input
                            type="color"
                            value={images[0].color2}
                            onChange={(e) => handleColorChange(0, 'color2', e.target.value)}
                            className={styles.colorPicker}
                            title="Chọn màu 2"
                          />
                          <input
                            type="text"
                            value={images[0].color2}
                            onChange={(e) => handleColorChange(0, 'color2', e.target.value)}
                            className={styles.hexInput}
                            placeholder="#ffffff"
                            pattern="^#[0-9A-Fa-f]{6}$"
                          />
                          <button
                            type="button"
                            onClick={() => handleEyeDropper(0, 'color2')}
                            className={styles.eyeDropperBtn}
                            title="Hút màu từ ảnh"
                          >
                            <Pipette size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleColorChange(0, 'color2', '')}
                            className={styles.removeColor2Btn}
                            title="Xóa màu 2"
                          >×</button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleColorChange(0, 'color2', '#ffffff')}
                          className={styles.addColor2Btn}
                          title="Thêm màu thứ 2"
                        >
                          + Màu 2
                        </button>
                      )}

                      {/* Preview split-circle */}
                      {images[0]?.color2 ? (
                        <div
                          className={styles.splitCirclePreview}
                          title={`${images[0]?.color1 || '#000000'} / ${images[0].color2}`}
                          style={{
                            background: `linear-gradient(90deg, ${images[0]?.color1 || '#000000'} 50%, ${images[0].color2} 50%)`,
                          }}
                        />
                      ) : (
                        <div
                          className={styles.splitCirclePreview}
                          title={images[0]?.color1 || '#000000'}
                          style={{ background: images[0]?.color1 || '#000000' }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* ── ẢNH BỔ SUNG / PHÂN LOẠI MÀU (tùy chọn) ── */}
              <div className={styles.additionalImagesSection}>
                <div className={styles.subSectionHeader}>
                  <label className={styles.label}>
                    Ảnh bổ sung / Phân loại màu (tùy chọn)
                  </label>
                  <span className={styles.subSectionHint}>
                    Hỗ trợ chọn hoặc tải lên nhiều ảnh cùng lúc qua R2
                  </span>
                </div>

                <ReactSortable
                  list={images.slice(1).map((img, i) => ({ ...img, id: i + 1 }))}
                  setList={(newList) => {
                    const mainImg = images[0] || { src: '', name: '', color1: '#000000', color2: '', preview: '' };
                    setImages([mainImg, ...newList.map(({ id, ...rest }) => rest)]);
                  }}
                  handle=".drag-handle-img"
                  animation={150}
                  ghostClass={styles.sortableGhost}
                >
                  {images.slice(1).map((img, index) => (
                    <div key={`img-${index}`} className={styles.additionalImageCard} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: '0.625rem' }}>
                      {/* Cột trái: Drag + Thumbnail */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                        <div className={`drag-handle-img ${styles.dragHandle}`} title="Kéo để sắp xếp">
                          <GripVertical size={15} />
                        </div>
                        <div
                          className={`${styles.thumbnailPreviewLg} ${styles.clickableThumb}`}
                          onClick={() => openR2Modal({ type: 'additional-replace', index: index + 1 }, 'manage')}
                          title="Bấm để chọn ảnh từ R2"
                        >
                          {img.src
                            ? /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={img.src} alt={`Ảnh ${index + 2}`} className={styles.thumbnailImage} />
                            : <div className={styles.thumbnailPlaceholder}><Image size={18} /></div>
                          }
                        </div>
                      </div>

                      {/* Cột phải: Chọn/Tải R2 + Link tùy chọn phụ + Tên màu & Chọn màu */}
                      <div className={styles.additionalImageRight}>
                        {/* Dòng 1: Tên file / trạng thái + nút R2 + nút dán link phụ + Xóa */}
                        <div className={styles.cardTopBar}>
                          <span
                            className={img.src ? styles.imageSourceName : styles.imageSourceEmpty}
                            title={img.src || 'Chưa chọn ảnh'}
                          >
                            {img.src ? getShortImageLabel(img.src) : 'Chưa chọn ảnh'}
                          </span>
                          <div className={styles.cardActionBtns}>
                            <button
                              type="button"
                              onClick={() => openR2Modal({ type: 'additional-replace', index: index + 1 }, 'manage')}
                              className={styles.r2ChipBtn}
                              title="Chọn ảnh từ thư viện R2"
                            >
                              <FolderOpen size={12} />
                              Chọn R2
                            </button>
                            <button
                              type="button"
                              onClick={() => openR2Modal({ type: 'additional-replace', index: index + 1 }, 'upload')}
                              className={styles.r2ChipBtnPrimary}
                              title="Tải ảnh mới lên R2"
                            >
                              <Upload size={12} />
                              Tải R2
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleImageLink(index + 1)}
                              className={`${styles.linkToggleBtnSm} ${img.showLink ? styles.linkToggleBtnActive : ''}`}
                              title="Tùy chọn phụ: dán hoặc sửa link ảnh"
                            >
                              <LinkIcon size={12} />
                              {img.showLink ? 'Ẩn link' : 'Link'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(index + 1)}
                              className={styles.removeImageButton}
                              title="Xóa ảnh này"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>

                        {/* Tùy chọn phụ: Ô dán link */}
                        {img.showLink && (
                          <div className={styles.secondaryLinkRow}>
                            <input
                              type="text"
                              value={img.src || ''}
                              onChange={(e) => handleImageUrlChange(index + 1, e.target.value)}
                              className={styles.input}
                              placeholder={`Tùy chọn phụ: dán URL ảnh (VD: /images/products/product-${index + 2}.jpg)`}
                            />
                          </div>
                        )}

                        {/* Dòng 2: Tên màu + Màu 1 + Màu 2 + Preview */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', flexWrap: 'wrap' }}>
                          <div className={styles.dualColorGroup}>
                            <span className={styles.colorLabel}>Tên màu</span>
                            <input
                              type="text"
                              value={img.name || ''}
                              onChange={(e) => handleColorNameChange(index + 1, e.target.value)}
                              className={styles.colorNameInput}
                              placeholder="VD: Đỏ, Xanh..."
                              title="Tên màu"
                            />
                            <button
                              type="button"
                              onClick={() => handleGenerateColorName(index + 1)}
                              disabled={namingColorIndex === index + 1}
                              className={`${styles.colorAiBtn} ${styles.colorAiBtnSm}`}
                              title="Tạo tên màu theo bảng màu đã chọn bằng AI"
                            >
                              {namingColorIndex === index + 1 ? (
                                <Loader2 size={13} className={styles.spin} />
                              ) : (
                                <Sparkles size={13} />
                              )}
                            </button>
                          </div>
                          <div className={styles.dualColorGroup}>
                            <span className={styles.colorLabel}>Màu 1</span>
                            <input
                              type="color"
                              value={img.color1 || '#000000'}
                              onChange={(e) => handleColorChange(index + 1, 'color1', e.target.value)}
                              className={styles.colorPickerSm}
                              title="Chọn màu 1"
                            />
                            <input
                              type="text"
                              value={img.color1 || '#000000'}
                              onChange={(e) => handleColorChange(index + 1, 'color1', e.target.value)}
                              className={styles.hexInputSm}
                              placeholder="#000000"
                              pattern="^#[0-9A-Fa-f]{6}$"
                            />
                            <button
                              type="button"
                              onClick={() => handleEyeDropper(index + 1, 'color1')}
                              className={styles.eyeDropperBtn}
                              title="Hút màu từ ảnh"
                              style={{ width: '28px', height: '28px' }}
                            >
                              <Pipette size={14} />
                            </button>
                          </div>
                          {img.color2 ? (
                            <div className={styles.dualColorGroup}>
                              <span className={styles.colorLabel}>Màu 2</span>
                              <input
                                type="color"
                                value={img.color2}
                                onChange={(e) => handleColorChange(index + 1, 'color2', e.target.value)}
                                className={styles.colorPickerSm}
                                title="Chọn màu 2"
                              />
                              <input
                                type="text"
                                value={img.color2}
                                onChange={(e) => handleColorChange(index + 1, 'color2', e.target.value)}
                                className={styles.hexInputSm}
                                placeholder="#ffffff"
                                pattern="^#[0-9A-Fa-f]{6}$"
                              />
                              <button
                                type="button"
                                onClick={() => handleEyeDropper(index + 1, 'color2')}
                                className={styles.eyeDropperBtn}
                                title="Hút màu từ ảnh"
                                style={{ width: '28px', height: '28px' }}
                              >
                                <Pipette size={14} />
                              </button>
                              <button type="button" onClick={() => handleColorChange(index + 1, 'color2', '')} className={styles.removeColor2Btn} title="Xóa màu 2">×</button>
                            </div>
                          ) : (
                            <button type="button" onClick={() => handleColorChange(index + 1, 'color2', '#ffffff')} className={styles.addColor2Btn} title="Thêm màu 2">+ Màu 2</button>
                          )}
                          {/* Preview circle */}
                          <div
                            className={styles.splitCirclePreviewSm}
                            title={img.color2 ? `${img.color1 || '#000'} / ${img.color2}` : (img.color1 || '#000')}
                            style={{ background: img.color2 ? `linear-gradient(90deg, ${img.color1 || '#000'} 50%, ${img.color2} 50%)` : (img.color1 || '#000') }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </ReactSortable>

                {/* Thanh thêm ảnh bổ sung qua R2 (kèm kéo thả) + tùy chọn phụ dán link */}
                <div
                  className={`${styles.r2AddBar} ${dragZone === 'additional' ? styles.dropzoneActive : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragZone('additional');
                  }}
                  onDragLeave={() => setDragZone((prev) => (prev === 'additional' ? null : prev))}
                  onDrop={(e) => handleZoneDrop(e, { type: 'additional-add' })}
                >
                  <div className={styles.r2ActionRow}>
                    <button
                      type="button"
                      onClick={() => openR2Modal({ type: 'additional-add' }, 'manage')}
                      className={styles.r2SecondaryBtn}
                    >
                      <FolderOpen size={14} />
                      Chọn ảnh từ R2
                    </button>
                    <button
                      type="button"
                      onClick={() => openR2Modal({ type: 'additional-add' }, 'upload')}
                      className={styles.r2PrimaryBtn}
                    >
                      <Upload size={14} />
                      Tải ảnh lên R2
                    </button>
                    <button
                      type="button"
                      onClick={handleAddImageInput}
                      className={styles.linkToggleBtn}
                      title="Tùy chọn phụ: thêm dòng để dán link ảnh thủ công"
                    >
                      <LinkIcon size={13} />
                      + Dán link ảnh
                    </button>
                  </div>
                  <span className={styles.r2AddBarHint}>
                    Có thể kéo thả nhiều ảnh vào đây để tải lên R2
                  </span>
                </div>
              </div>

              {/* ── GALLERY HÌNH ẢNH (Thiết lập tỉ lệ) ── */}
              <div className={styles.gallerySection} style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #f1f5f9' }}>
                <div className={styles.subSectionHeader}>
                  <label className={styles.label}>
                    Galery hình ảnh (Thiết lập tỉ lệ)
                  </label>
                  <span className={styles.subSectionHint}>
                    Chọn / tải ảnh qua R2 và thiết lập tỷ lệ hiển thị
                  </span>
                </div>
                <p className="text-xs text-gray-500 mb-3" style={{ marginBottom: '0.75rem' }}>
                  Nhập tỷ lệ ảnh (width x height) để hiển thị trong React Photo Gallery.
                </p>

                <ReactSortable
                  list={formData.gallery.map((img, i) => ({ ...img, id: i }))}
                  setList={(newList) => {
                    dispatch({ type: 'SET_GALLERY', gallery: newList.map(({ id, ...rest }) => rest) });
                  }}
                  handle=".drag-handle-gallery"
                  animation={150}
                  ghostClass={styles.sortableGhost}
                >
                  {formData.gallery.map((img, index) => (
                    <div key={`gallery-${index}`} className={styles.galleryCard}>
                      <div className={styles.galleryCardTop}>
                        <div className={`drag-handle-gallery ${styles.dragHandle}`} title="Kéo để sắp xếp">
                          <GripVertical size={16} />
                        </div>

                        <div
                          className={`${styles.galleryThumb} ${styles.clickableThumb}`}
                          onClick={() => openR2Modal({ type: 'gallery-replace', index }, 'manage')}
                          title="Bấm để chọn ảnh từ R2"
                        >
                          {img.src ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={img.src}
                              alt={`Gallery ${index + 1}`}
                              className={styles.thumbnailImage}
                            />
                          ) : (
                            <div className={styles.thumbnailPlaceholder}><Image size={16} /></div>
                          )}
                        </div>

                        <div className={styles.gallerySourceInfo}>
                          <span
                            className={img.src ? styles.imageSourceName : styles.imageSourceEmpty}
                            title={img.src || 'Chưa chọn ảnh'}
                          >
                            {img.src ? getShortImageLabel(img.src) : `Ảnh Gallery #${index + 1}`}
                          </span>
                          <div className={styles.cardActionBtns} style={{ marginTop: '0.25rem' }}>
                            <button
                              type="button"
                              onClick={() => openR2Modal({ type: 'gallery-replace', index }, 'manage')}
                              className={styles.r2ChipBtn}
                              title="Chọn ảnh từ kho R2"
                            >
                              <FolderOpen size={12} />
                              Chọn R2
                            </button>
                            <button
                              type="button"
                              onClick={() => openR2Modal({ type: 'gallery-replace', index }, 'upload')}
                              className={styles.r2ChipBtnPrimary}
                              title="Tải ảnh mới lên R2"
                            >
                              <Upload size={12} />
                              Tải R2
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleGalleryLink(index)}
                              className={`${styles.linkToggleBtnSm} ${img.showLink ? styles.linkToggleBtnActive : ''}`}
                              title="Tùy chọn phụ: dán hoặc sửa link ảnh"
                            >
                              <LinkIcon size={12} />
                              {img.showLink ? 'Ẩn link' : 'Link'}
                            </button>
                          </div>
                        </div>

                        <div className={styles.dimensionGroup} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <span className={styles.colorLabel} style={{ minWidth: 'auto' }}>W:</span>
                          <input
                            type="number"
                            value={img.width || 3}
                            onChange={(e) => handleGalleryWidthChange(index, e.target.value)}
                            className={styles.hexInput}
                            style={{ width: '48px' }}
                          />
                          <span className={styles.colorLabel} style={{ minWidth: 'auto' }}>H:</span>
                          <input
                            type="number"
                            value={img.height || 4}
                            onChange={(e) => handleGalleryHeightChange(index, e.target.value)}
                            className={styles.hexInput}
                            style={{ width: '48px' }}
                          />
                        </div>

                        <select
                          value={img.aspectRatio || 'landscape-3-4'}
                          onChange={(e) => handleGalleryAspectRatioChange(index, e.target.value)}
                          className={styles.select}
                          style={{ width: '125px', padding: '0.35rem 0.5rem', fontSize: '0.75rem' }}
                        >
                          <option value="landscape-3-4">Ngang 4:3</option>
                          <option value="square">Vuông 1:1</option>
                          <option value="portrait">Dọc 3:4</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => handleRemoveGalleryItem(index)}
                          className={styles.removeImageButton}
                          title="Xóa ảnh Gallery"
                        >
                          <X size={16} />
                        </button>
                      </div>

                      {img.showLink && (
                        <div className={styles.secondaryLinkRow} style={{ marginTop: '0.5rem' }}>
                          <input
                            type="text"
                            value={img.src || ''}
                            onChange={(e) => handleGalleryImageUrlChange(index, e.target.value)}
                            className={styles.input}
                            placeholder={`Tùy chọn phụ: dán URL ảnh Gallery (VD: /images/products/gallery-${index + 1}.jpg)`}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </ReactSortable>

                {/* Thanh thêm ảnh Gallery qua R2 + tùy chọn phụ dán link */}
                <div
                  className={`${styles.r2AddBar} ${dragZone === 'gallery' ? styles.dropzoneActive : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragZone('gallery');
                  }}
                  onDragLeave={() => setDragZone((prev) => (prev === 'gallery' ? null : prev))}
                  onDrop={(e) => handleZoneDrop(e, { type: 'gallery-add' })}
                >
                  <div className={styles.r2ActionRow}>
                    <button
                      type="button"
                      onClick={() => openR2Modal({ type: 'gallery-add' }, 'manage')}
                      className={styles.r2SecondaryBtn}
                    >
                      <FolderOpen size={14} />
                      Chọn ảnh Gallery từ R2
                    </button>
                    <button
                      type="button"
                      onClick={() => openR2Modal({ type: 'gallery-add' }, 'upload')}
                      className={styles.r2PrimaryBtn}
                    >
                      <Upload size={14} />
                      Tải ảnh Gallery lên R2
                    </button>
                    <button
                      type="button"
                      onClick={handleAddGalleryItem}
                      className={styles.linkToggleBtn}
                      title="Tùy chọn phụ: thêm dòng để dán link ảnh Gallery thủ công"
                    >
                      <LinkIcon size={13} />
                      + Dán link ảnh
                    </button>
                  </div>
                  <span className={styles.r2AddBarHint}>
                    Có thể kéo thả nhiều ảnh vào đây để tải lên R2
                  </span>
                </div>
              </div>
            </div>

          </div>

          <div className={`${styles.formRow} ${styles.twoColumns}`}>
            <div className={styles.formSection}>
              <h3 className={styles.sectionTitle}>
                <Tag className={styles.sectionIcon} />
                Thông tin sản phẩm
              </h3>

              <div className={styles.formGroup}>
                <label className={styles.label}>
                  Chọn danh mục <span className={styles.required}>*</span>
                </label>
                <select
                  value={
                    categories.find(
                      (c) => c.category === formData.category && (!c.productLine || c.productLine === formData.productLine)
                    )?.key || formData.category
                  }
                  onChange={handleCategoryChange}
                  className={styles.select}
                  required
                  aria-label="Danh mục sản phẩm"
                >
                  <option value="">Chọn danh mục</option>
                  {categories.map((cat) => (
                    <option key={cat.key || cat.category} value={cat.key || cat.category}>
                      {cat.categoryNameVN}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Dòng sản phẩm</label>
                <select
                  value={formData.productLine}
                  onChange={handleProductLineChange}
                  className={styles.select}
                  aria-label="Dòng sản phẩm"
                  disabled={productLineOptions.length === 0}
                >
                  <option value="">Không áp dụng</option>
                  {productLineOptions.map((line) => (
                    <option key={line.value} value={line.value}>
                      {line.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Kiểu cổ</label>
                <select
                  value={formData.collarType}
                  onChange={handleCollarTypeChange}
                  className={styles.select}
                  aria-label="Kiểu cổ"
                  disabled={collarTypeOptions.length === 0}
                >
                  <option value="">Không áp dụng</option>
                  {collarTypeOptions.map((collar) => (
                    <option key={collar.value} value={collar.value}>
                      {collar.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Loại áo</label>
                <select
                  value={formData.shirtType}
                  onChange={(e) => dispatch({ type: 'UPDATE_FIELD', field: 'shirtType', value: e.target.value })}
                  className={styles.select}
                  aria-label="Loại áo"
                >
                  <option value="">Không áp dụng</option>
                  {shirtTypeOptions.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Thứ tự hiển thị</label>
                <input
                  type="number"
                  value={formData.displayOrder}
                  onChange={(e) => dispatch({ type: 'UPDATE_FIELD', field: 'displayOrder', value: Number(e.target.value) })}
                  className={styles.input}
                  placeholder="0"
                  aria-label="Thứ tự hiển thị"
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Chất liệu</label>
                <input
                  type="text"
                  value={formData.material}
                  onChange={(e) => dispatch({ type: 'UPDATE_FIELD', field: 'material', value: e.target.value })}
                  className={styles.input}
                  placeholder="Chất liệu (ví dụ: Cotton, Polyester)"
                  aria-label="Chất liệu"
                />
              </div>

              <div className={styles.formGroup} style={{ gridColumn: 'span 2' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label className={styles.label} style={{ margin: 0 }}>
                    Khách hàng đã đặt sản phẩm này & Link
                  </label>
                  <button
                    type="button"
                    onClick={handleAddCustomerRow}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#105d97] dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-300"
                  >
                    <Plus size={14} /> Thêm khách hàng
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                  {customerPairs.map((pair, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                        <input
                          type="text"
                          placeholder={`Tên KH #${idx + 1} (VD: Bloom Fitness & Yoga)`}
                          value={pair.name}
                          onChange={(e) => handleCustomerPairChange(idx, 'name', e.target.value)}
                          className={styles.input}
                          aria-label={`Tên khách hàng #${idx + 1}`}
                        />
                        <input
                          type="text"
                          placeholder={`Link FB / Website #${idx + 1} (VD: https://facebook.com/...)`}
                          value={pair.link}
                          onChange={(e) => handleCustomerPairChange(idx, 'link', e.target.value)}
                          className={styles.input}
                          aria-label={`Link khách hàng #${idx + 1}`}
                        />
                      </div>
                      {customerPairs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomerRow(idx)}
                          className="cursor-pointer rounded-md border border-red-200 bg-red-50 p-2 text-red-500 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-300"
                          title="Xóa dòng này"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <span className={`${styles.helpText} mt-1.5 block text-xs text-slate-500 dark:text-slate-400`}>
                  Tách riêng 2 ô (Tên khách hàng & Link FB / Website). Link sẽ hiển thị nhấp được trên trang chi tiết sản phẩm.
                </span>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>
                  Lựa chọn giá sản phẩm <span className={styles.required}>*</span>
                </label>
                <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.25rem', marginBottom: '0.5rem', alignItems: 'center' }}>
                  <label className="text-gray-700" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 500 }}>
                    <input
                      type="radio"
                      name="priceType"
                      value="numeric"
                      checked={priceType === 'numeric'}
                      onChange={() => {
                        setPriceType('numeric');
                      }}
                      style={{ cursor: 'pointer', width: '1rem', height: '1rem', accentColor: '#105d97' }}
                    />
                    Nhập giá cụ thể
                  </label>
                  <label className="text-gray-700" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 500 }}>
                    <input
                      type="radio"
                      name="priceType"
                      value="contact"
                      checked={priceType === 'contact'}
                      onChange={() => {
                        setPriceType('contact');
                        dispatch({ type: 'UPDATE_FIELD', field: 'price', value: 0 });
                        dispatch({ type: 'UPDATE_FIELD', field: 'originalPrice', value: 0 });
                      }}
                      style={{ cursor: 'pointer', width: '1rem', height: '1rem', accentColor: '#105d97' }}
                    />
                    Liên hệ
                  </label>
                </div>
              </div>

              {priceType === 'numeric' ? (
                <>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>
                      Giá bán <span className={styles.required}>*</span>
                    </label>
                    <input
                      type="number"
                      value={formData.price}
                      onChange={(e) => dispatch({ type: 'UPDATE_FIELD', field: 'price', value: Number(e.target.value) })}
                      className={styles.input}
                      min="0"
                      placeholder="Giá bán"
                      required
                      aria-label="Giá bán"
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label}>Giá gốc</label>
                    <input
                      type="number"
                      value={formData.originalPrice}
                      onChange={(e) => dispatch({ type: 'UPDATE_FIELD', field: 'originalPrice', value: Number(e.target.value) })}
                      className={styles.input}
                      min="0"
                      placeholder="Giá gốc"
                      aria-label="Giá gốc"
                    />
                  </div>
                </>
              ) : (
                <div className={styles.formGroup}>
                  <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-200">
                    <span className="font-semibold">Giá: Liên hệ</span>
                    <span className="text-blue-500 dark:text-sky-300">(Sản phẩm sẽ hiển thị nhãn "Liên hệ" thay vì số tiền trên website)</span>
                  </div>
                </div>
              )}
            </div>

            <div className={styles.formSection}>
              <h3 className={styles.sectionTitle}>
                <Star className={styles.sectionIcon} />
                Cài đặt nâng cao
              </h3>

              <div className={styles.formGroup}>
                <div className={styles.checkboxContainer}>
                  <input
                    type="checkbox"
                    checked={formData.isNew}
                    onChange={(e) => dispatch({ type: 'UPDATE_FIELD', field: 'isNew', value: e.target.checked })}
                    className={styles.checkbox}
                    aria-label="Sản phẩm mới"
                  />
                  <label className={styles.checkboxLabel}>Sản phẩm mới</label>
                </div>
              </div>

              <div className={styles.formGroup}>
                <div className={styles.checkboxContainer}>
                  <input
                    type="checkbox"
                    checked={formData.isFeatured}
                    onChange={(e) => dispatch({ type: 'UPDATE_FIELD', field: 'isFeatured', value: e.target.checked })}
                    className={styles.checkbox}
                    aria-label="Sản phẩm nổi bật"
                  />
                  <label className={styles.checkboxLabel}>Sản phẩm nổi bật</label>
                </div>
              </div>

              <div className={styles.formGroup}>
                <div className={styles.checkboxContainer}>
                  <input
                    type="checkbox"
                    checked={formData.visibleOnArticle}
                    onChange={(e) => dispatch({ type: 'UPDATE_FIELD', field: 'visibleOnArticle', value: e.target.checked })}
                    className={styles.checkbox}
                    aria-label="Hiển thị sản phẩm ở trang bài viết"
                  />
                  <label className={styles.checkboxLabel}>Hiển thị ở trang bài viết</label>
                </div>
              </div>

              <div className={styles.formGroup}>
                {(() => {
                  const wc = countProductContentWords(formData.content || '');
                  // Bảo hộ lao động, Phụ kiện & Quà tặng: minWords = 0 (không cần bài mô tả dài)
                  const minWords = getMinIndexableWords(formData);
                  const willIndex = formData.allowIndex === true && wc >= minWords;
                  const needsMoreWords = formData.allowIndex === true && wc < minWords;
                  return (
                    <div
                      className={`${styles.indexToggleCard} ${
                        willIndex
                          ? styles.indexToggleCardActive
                          : needsMoreWords
                          ? styles.indexToggleCardWarn
                          : ''
                      }`}
                    >
                      <div className={styles.indexToggleRow}>
                        <div className={styles.indexToggleInfo}>
                          <label htmlFor="allowIndexSwitch" className={styles.indexToggleLabel}>
                            Cho phép Google index
                          </label>
                          <span className={styles.indexToggleHint}>
                            {minWords > 0
                              ? <>Chỉ index &amp; vào sitemap khi bật công tắc này và nội dung chi tiết ≥ {minWords} chữ.</>
                              : <>Nhóm Bảo hộ lao động / Phụ kiện &amp; Quà tặng: không cần nội dung dài, bật công tắc là được index.</>}
                          </span>
                        </div>
                        <button
                          id="allowIndexSwitch"
                          type="button"
                          role="switch"
                          aria-checked={Boolean(formData.allowIndex)}
                          aria-label="Cho phép Google index"
                          onClick={() =>
                            dispatch({
                              type: 'UPDATE_FIELD',
                              field: 'allowIndex',
                              value: !formData.allowIndex,
                            })
                          }
                          className={`${styles.switchTrack} ${formData.allowIndex ? styles.switchTrackOn : ''}`}
                        >
                          <span
                            className={`${styles.switchThumb} ${formData.allowIndex ? styles.switchThumbOn : ''}`}
                          />
                        </button>
                      </div>
                      <div className={styles.indexStatusLine}>
                        {willIndex ? (
                          <span className={styles.indexStatusOk}>
                            Đủ điều kiện index &amp; vào sitemap ({wc} chữ)
                          </span>
                        ) : needsMoreWords ? (
                          <span className={styles.indexStatusWarn}>
                            Đang noindex — cần thêm {minWords - wc} chữ (hiện {wc}/{minWords} chữ)
                          </span>
                        ) : (
                          <span className={styles.indexStatusOff}>
                            Đang tắt: noindex, follow — không đưa vào sitemap ({wc} chữ)
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Đánh giá (0-5)</label>
                <input
                  type="number"
                  value={formData.rating}
                  onChange={(e) => dispatch({ type: 'UPDATE_FIELD', field: 'rating', value: Number(e.target.value) })}
                  className={styles.input}
                  min="0"
                  max="5"
                  step="0.1"
                  aria-label="Đánh giá"
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Số lượng đánh giá</label>
                <input
                  type="number"
                  value={formData.reviewCount}
                  onChange={(e) => dispatch({ type: 'UPDATE_FIELD', field: 'reviewCount', value: Number(e.target.value) })}
                  className={styles.input}
                  min="0"
                  aria-label="Số lượng đánh giá"
                />
              </div>
            </div>
          </div>

          <div className={styles.formSection}>
            <div className={styles.sectionHeaderRow}>
              <h3 className={styles.sectionTitle}>
                <FileEdit className={styles.sectionIcon} />
                Nội dung chi tiết
              </h3>
              <div className={styles.contentHeaderActions}>
                <button
                  type="button"
                  onClick={handleInsertContentTemplate}
                  disabled={isOptimizingContent}
                  className={styles.aiActionBtnSecondary}
                  title="Chèn sẵn 5 mục H2 chuẩn để điền nhanh rồi để AI viết lại"
                >
                  <FileText size={13} />
                  Chèn khung 5 mục H2
                </button>
                <button
                  type="button"
                  onClick={handleOptimizeSeoContent}
                  disabled={isOptimizingContent}
                  className={styles.aiActionBtn}
                  title="Dùng Gemini AI viết lại chi tiết bài viết khoảng 400–600 chữ dựa trên 5 mục H2 đã điền"
                >
                  {isOptimizingContent ? (
                    <>
                      <Loader2 size={13} className={styles.spin} />
                      Đang viết bài 400–600 chữ...
                    </>
                  ) : (
                    <>
                      <Sparkles size={13} />
                      Viết lại chi tiết bằng AI (400–600 chữ)
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className={styles.contentStructureHint}>
              <span className={styles.contentStructureTitle}>Cấu trúc 5 mục H2 chuẩn (AI viết lại khoảng 400–600 chữ):</span>
              <ul className={styles.contentStructureList}>
                <li><strong>Mẫu này dành cho ai:</strong> ngành, vị trí, môi trường làm việc.</li>
                <li><strong>Vải:</strong> tên vải, thành phần, lý do chọn (chỉ ghi thông số đã xác minh).</li>
                <li><strong>Thiết kế:</strong> kiểu cổ, form, tay, túi, nẹp, vị trí logo.</li>
                <li><strong>Màu và size:</strong> tên màu cụ thể, size S–3XL, may đo riêng.</li>
                <li><strong>Khách hàng đã may mẫu này:</strong> 2–3 câu, kèm link sang case study.</li>
              </ul>
            </div>

            <div className={styles.formGroup}>
              <div className={styles.fieldHeaderRow}>
                <label className={styles.label}>Nội dung</label>
                {(() => {
                  const wc = countProductContentWords(formData.content || '');
                  const isIdeal = wc >= 400 && wc <= 600;
                  return (
                    <span className={`${styles.wordCountBadge} ${isIdeal ? styles.wordCountIdeal : ''}`}>
                      {wc} chữ {isIdeal ? '(Chuẩn 400–600 chữ)' : '(Mục tiêu: 400–600 chữ)'}
                    </span>
                  );
                })()}
              </div>
              <Editor
                content={formData.content || ''}
                onChange={handleContentChange}
              />
            </div>
          </div>

          <div className={styles.formSection}>
            <div className={styles.sectionHeaderRow}>
              <h3 className={styles.sectionTitle}>
                <HelpCircle className={styles.sectionIcon} />
                Câu hỏi thường gặp (FAQ)
              </h3>
              <button
                type="button"
                onClick={handleGenerateAiFaqs}
                disabled={isGeneratingFaqs}
                className={styles.aiActionBtn}
                title="Dùng Gemini AI tự động tạo các câu hỏi thường gặp cho sản phẩm"
              >
                {isGeneratingFaqs ? (
                  <>
                    <Loader2 size={13} className={styles.spin} />
                    Đang tạo FAQ...
                  </>
                ) : (
                  <>
                    <Sparkles size={13} />
                    Tạo FAQ bằng AI
                  </>
                )}
              </button>
            </div>

            <div className={styles.faqList}>
              {(formData.faqs || []).map((faq, index) => (
                <div key={index} className={styles.faqItem}>
                  <div className={styles.faqHeader}>
                    <span className={styles.faqIndex}>Câu hỏi {index + 1}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFaq(index)}
                      className={styles.removeFaqButton}
                    >
                      Xóa
                    </button>
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label}>Câu hỏi</label>
                    <input
                      type="text"
                      value={faq.question || ''}
                      onChange={(e) => handleUpdateFaq(index, 'question', e.target.value)}
                      className={styles.input}
                      placeholder="Ví dụ: Thời gian sản xuất mẫu này là bao lâu?"
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label}>Câu trả lời</label>
                    <textarea
                      value={faq.answer || ''}
                      onChange={(e) => handleUpdateFaq(index, 'answer', e.target.value)}
                      className={styles.textarea}
                      rows={3}
                      placeholder="Nhập câu trả lời hiển thị trên trang sản phẩm"
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleAddFaq}
              className={styles.addImageButton}
            >
              <Plus size={16} />
              Thêm câu hỏi FAQ
            </button>
          </div>

          <div className={styles.actionButtons}>
            <button
              type="button"
              onClick={() => router.push('/dashboard/san-pham')}
              className={styles.cancelButton}
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={styles.submitButton}
            >
              {isSubmitting ? 'Đang xử lý...' : id ? 'Cập nhật' : 'Thêm'}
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
          subtitle="Chọn ảnh có sẵn hoặc tải ảnh sản phẩm mới lên Cloudflare R2"
          confirmLabel={isR2MultiTarget ? 'Chọn ảnh sản phẩm' : 'Chọn ảnh này'}
        />

        {/* Custom EyeDropper Modal */}
        {eyeDropperState.open && (
          <div className={styles.modal} onClick={() => setEyeDropperState({ open: false, index: null, colorKey: null, hoveredColor: null })}>
            <div className={styles.modalContent} style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
              <p className="mb-3 text-[0.8125rem] text-slate-500 dark:text-slate-400">
                Di chuột lên ảnh và click để chọn màu cho <strong>{eyeDropperState.colorKey === 'color1' ? 'Màu 1' : 'Màu 2'}</strong>
              </p>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                <div className="flex flex-1 cursor-crosshair justify-center overflow-hidden rounded-[10px] border-2 border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                  <canvas
                    ref={eyeDropperCanvasRef}
                    onMouseMove={handleCanvasMouseMove}
                    onClick={handleCanvasClick}
                    style={{ display: 'block', maxWidth: '100%', cursor: 'crosshair' }}
                  />
                </div>
                {/* Color preview panel */}
                <div className="flex min-w-[100px] flex-col items-center gap-3 rounded-[10px] border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Màu hiện tại</span>
                  <div style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    background: eyeDropperState.hoveredColor || '#ffffff',
                    border: '3px solid #d1d5db',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                    transition: 'background 0.05s',
                  }} />
                  <span className="min-w-[80px] rounded-md border border-slate-200 bg-white px-2 py-1 text-center font-mono text-sm font-bold text-gray-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200">
                    {eyeDropperState.hoveredColor || '---'}
                  </span>
                </div>
              </div>
              <div className={styles.modalActions}>
                <button
                  type="button"
                  onClick={() => setEyeDropperState({ open: false, index: null, colorKey: null, hoveredColor: null })}
                  className={styles.modalButton}
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}

        <ToastContainer />
      </div>
    </AdminLayout>
  );
}
