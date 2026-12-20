import { NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import { FiEdit2, FiTrash2, FiImage } from "react-icons/fi";
import { GalleryImage } from "./ImageGallery";

interface Props extends NodeViewProps {
  onEditRequest: (images: GalleryImage[], getPos: () => number, title?: string) => void;
}

const ImageGalleryView = ({
  node,
  editor,
  getPos,
  deleteNode,
  onEditRequest,
}: Props) => {
  const images: GalleryImage[] = Array.isArray(node.attrs.images)
    ? node.attrs.images
    : [];
  const title: string = node.attrs.title || "Thư viện hình ảnh";
  // Số ô xem trước (tối đa 8 ảnh + ô "+N") → số cột không để cột trống.
  const previewCells = Math.min(images.length, 8) + (images.length > 8 ? 1 : 0);
  const previewColumns = previewCells <= 4 ? Math.max(previewCells, 1) : previewCells <= 6 ? 3 : 4;

  const handleEdit = () => {
    onEditRequest(images, getPos as () => number, title);
  };

  const handleDelete = () => {
    deleteNode();
  };

  return (
    <NodeViewWrapper
      as="div"
      className="relative group my-4 rounded-xl border-2 border-dashed border-[#105d97]/30 bg-blue-50/30 select-none"
      data-drag-handle
    >
      {/* Overlay toolbar */}
      <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={handleEdit}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#105d97] text-white text-xs font-semibold rounded-lg shadow-md hover:bg-[#0d4a7a] transition-colors"
          title="Chỉnh sửa gallery"
        >
          <FiEdit2 className="w-3.5 h-3.5" />
          Sửa
        </button>
        <button
          type="button"
          onClick={handleDelete}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500 text-white text-xs font-semibold rounded-lg shadow-md hover:bg-red-600 transition-colors"
          title="Xóa gallery"
        >
          <FiTrash2 className="w-3.5 h-3.5" />
          Xóa
        </button>
      </div>

      {/* Preview header */}
      <div className="flex items-center gap-2 px-4 pt-3 pb-2 border-b border-[#105d97]/20">
        <FiImage className="w-4 h-4 text-[#105d97]" />
        <span className="text-sm font-semibold text-[#105d97]">{title}</span>
        <span className="ml-auto text-xs text-gray-400">{images.length} ảnh</span>
      </div>

      {/* Image grid preview — dạng cột (masonry): ảnh giữ đúng tỷ lệ gốc, không cắt, lấp kín bề ngang khung.
          Số cột theo số ô để không có cột trống: 1–4 ô → bằng số ô, 5–6 → 3 cột, ≥7 → 4 cột. */}
      <div className="p-3 gap-2" style={{ columnCount: previewColumns }}>
        {images.slice(0, 8).map((img, idx) => (
          <div
            key={idx}
            className="mb-2 break-inside-avoid rounded-md overflow-hidden border border-gray-200"
          >
            {img.src ? (
              // Ghi đè style .ProseMirror img (globals.css: margin 1rem 0, bo góc, bóng, phóng khi hover)
              // để ảnh xem trước lấp kín ô, không có khoảng trống trên/dưới.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={img.src}
                alt={img.altText || `Ảnh ${idx + 1}`}
                className="block w-full h-auto !m-0 !rounded-none !shadow-none !transform-none"
                loading="lazy"
              />
            ) : (
              <div className="aspect-[4/3] w-full bg-gray-100 flex items-center justify-center text-gray-300">
                <FiImage className="w-5 h-5" />
              </div>
            )}
          </div>
        ))}
        {images.length > 8 && (
          <div className="mb-2 break-inside-avoid aspect-[4/3] rounded-md bg-gray-100 border border-gray-200 flex items-center justify-center text-xs text-gray-400 font-medium">
            +{images.length - 8}
          </div>
        )}
      </div>

      {/* Click hint */}
      <p className="text-center text-xs text-gray-400 pb-2">
        Hover để chỉnh sửa hoặc xóa gallery
      </p>
    </NodeViewWrapper>
  );
};

export default ImageGalleryView;
