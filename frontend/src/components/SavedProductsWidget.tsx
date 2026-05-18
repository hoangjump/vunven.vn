'use client';

import { useState, useEffect, useCallback, useRef, DragEvent } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import api from '@/lib/api';
import { showToast } from '@/components/Toast';
import {
  Package,
  FolderOpen,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  ExternalLink,
  Loader2,
  GripVertical,
  ChevronDown,
  ChevronUp,
  Copy,
  Globe,
  Lock,
  Share2,
  MoreHorizontal,
} from 'lucide-react';

/* ===== Types ===== */
interface SavedProduct {
  id: number;
  name: string;
  platform: string;
  productUrl: string;
  affiliateUrl: string;
  shortUrl: string;
  imageUrl: string | null;
  price: number | null;
  shopName: string | null;
  createdAt: string;
}

interface CollectionData {
  id: number;
  title: string;
  description: string | null;
  slug: string;
  isPublic: boolean;
  viewCount: number;
  itemCount: number;
  createdAt: string;
  items?: { id: number; savedProduct: SavedProduct }[];
}

const platformStyle: Record<string, { label: string; color: string }> = {
  shopee: { label: 'Shopee', color: 'bg-orange-100 text-orange-700' },
  lazada: { label: 'Lazada', color: 'bg-blue-100 text-blue-700' },
  tiki: { label: 'Tiki', color: 'bg-sky-100 text-sky-700' },
  tiktok: { label: 'TikTok', color: 'bg-gray-800 text-white' },
};

interface SavedProductsWidgetProps {
  refreshKey?: number;
}

export default function SavedProductsWidget({ refreshKey = 0 }: SavedProductsWidgetProps) {
  /* ===== State ===== */
  const [products, setProducts] = useState<SavedProduct[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [collections, setCollections] = useState<CollectionData[]>([]);
  const [loadingCollections, setLoadingCollections] = useState(true);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  const [dragOverCollectionId, setDragOverCollectionId] = useState<number | null>(null);
  const [draggingProductId, setDraggingProductId] = useState<number | null>(null);

  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [copiedSlug, setCopiedSlug] = useState('');
  const [expanded, setExpanded] = useState(false);

  const [expandedCollectionId, setExpandedCollectionId] = useState<number | null>(null);
  const [collectionDetail, setCollectionDetail] = useState<CollectionData | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [activeProductMenu, setActiveProductMenu] = useState<number | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top?: number; bottom?: number; right: number } | null>(null);
  const [widgetTab, setWidgetTab] = useState<'history' | 'collections'>('history');
  const [addingProductId, setAddingProductId] = useState<number | null>(null);

  /* ===== Fetch ===== */
  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const { data } = await api.get('/saved-products?page=1');
      setProducts(data.data?.products || []);
      setTotalProducts(data.data?.total || 0);
    } catch {
      /* silent */
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const fetchCollections = useCallback(async () => {
    setLoadingCollections(true);
    try {
      const { data } = await api.get('/collections/my');
      setCollections(data.data || []);
    } catch {
      /* silent */
    } finally {
      setLoadingCollections(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchCollections();
  }, [fetchProducts, fetchCollections, refreshKey]);

  /* ===== Actions ===== */
  const handleRename = async (id: number) => {
    if (!editName.trim()) return;
    try {
      await api.patch(`/saved-products/${id}`, { name: editName.trim() });
      setEditingId(null);
      fetchProducts();
    } catch { /* silent */ }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/saved-products/${id}`);
      fetchProducts();
    } catch { /* silent */ }
  };

  const handleCreateCollection = async () => {
    if (!newTitle.trim()) return;
    try {
      await api.post('/collections', { title: newTitle.trim() });
      setNewTitle('');
      setShowCreateForm(false);
      fetchCollections();
    } catch { /* silent */ }
  };

  const handleDeleteCollection = async (id: number) => {
    try {
      await api.delete(`/collections/${id}`);
      if (expandedCollectionId === id) {
        setExpandedCollectionId(null);
        setCollectionDetail(null);
      }
      fetchCollections();
    } catch { /* silent */ }
  };

  const handleDropOnCollection = async (collectionId: number, productId: number) => {
    try {
      await api.post(`/collections/${collectionId}/items`, { savedProductId: productId });
      fetchCollections();
      if (expandedCollectionId === collectionId) {
        loadCollectionDetail(collectionId);
      }
    } catch {
      /* silent - probably already added */
    }
  };

  const loadCollectionDetail = async (id: number) => {
    setLoadingDetail(true);
    try {
      const { data } = await api.get(`/collections/${id}`);
      setCollectionDetail(data.data);
    } catch { /* silent */ }
    finally { setLoadingDetail(false); }
  };

  const handleRemoveItem = async (collectionId: number, itemId: number) => {
    try {
      await api.delete(`/collections/${collectionId}/items/${itemId}`);
      loadCollectionDetail(collectionId);
      fetchCollections();
    } catch { /* silent */ }
  };

  const handleAddToCollection = async (collectionId: number, productId: number) => {
    try {
      await api.post(`/collections/${collectionId}/items`, { savedProductId: productId });
      setAddingProductId(null);
      fetchCollections();
      if (expandedCollectionId === collectionId) loadCollectionDetail(collectionId);
    } catch {
      showToast('Sản phẩm đã có trong bộ sưu tập', 'warning');
      setAddingProductId(null);
    }
  };

  const copyLink = (product: SavedProduct) => {
    const link = product.shortUrl || product.affiliateUrl || product.productUrl;
    navigator.clipboard.writeText(link);
    setCopiedId(product.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const copyShareLink = (slug: string) => {
    navigator.clipboard.writeText(`https://vunven.vn/c/${slug}`);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(''), 1500);
  };

  /* ===== Drag & Drop ===== */
  const onDragStart = (e: DragEvent, productId: number) => {
    e.dataTransfer.setData('productId', String(productId));
    e.dataTransfer.effectAllowed = 'copy';
    setDraggingProductId(productId);
  };

  const onDragEnd = () => {
    setDraggingProductId(null);
    setDragOverCollectionId(null);
  };

  const onDragOver = (e: DragEvent, collectionId: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setDragOverCollectionId(collectionId);
  };

  const onDragLeave = () => {
    setDragOverCollectionId(null);
  };

  const onDrop = (e: DragEvent, collectionId: number) => {
    e.preventDefault();
    const productId = Number(e.dataTransfer.getData('productId'));
    if (productId) {
      handleDropOnCollection(collectionId, productId);
    }
    setDragOverCollectionId(null);
    setDraggingProductId(null);
  };

  /* ===== Render ===== */
  if (!expanded) {
    return (
      <button
        onClick={() => setExpanded(true)}
        className="w-full flex items-center justify-between p-3 bg-canvas backdrop-blur rounded-md border border-hairline-soft shadow-card hover:shadow-card transition-all text-sm text-vv-textMuted"
      >
        <span className="flex items-center gap-2">
          <Package className="w-4 h-4" />
          Sản phẩm đã lưu ({totalProducts}) · Bộ sưu tập ({collections.length})
        </span>
        <ChevronDown className="w-4 h-4" />
      </button>
    );
  }

  /* --- Shared sub-components --- */
  const renderProductItem = (p: SavedProduct, compact = false) => {
    const ps = platformStyle[p.platform] || platformStyle.shopee;
    return (
      <div
        key={p.id}
        draggable
        onDragStart={(e) => onDragStart(e, p.id)}
        onDragEnd={onDragEnd}
        className={`group flex items-center gap-2.5 p-2 rounded-md hover:bg-surface-soft transition-colors md:cursor-grab md:active:cursor-grabbing relative ${
          draggingProductId === p.id ? 'opacity-50 ring-2 ring-vv-orange' : ''
        }`}
      >
        {/* Drag handle — desktop only */}
        <GripVertical className="w-3 h-3 text-vv-textMuted opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 hidden md:block" />

        {/* Product image / badge */}
        {p.imageUrl ? (
          <img
            src={p.imageUrl}
            alt={p.name}
            className="w-10 h-10 rounded-sm object-cover flex-shrink-0 bg-surface-soft"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        ) : (
          <div className={`w-10 h-10 rounded-sm flex items-center justify-center flex-shrink-0 ${ps.color}`}>
            <Package className="w-4 h-4" />
          </div>
        )}

        {/* Name + date */}
        <div className="flex-1 min-w-0">
          {editingId === p.id ? (
            <div className="flex gap-1">
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRename(p.id);
                  if (e.key === 'Escape') setEditingId(null);
                }}
                className="flex-1 text-xs border rounded px-1.5 py-0.5 focus:ring-1 focus:ring-orange-300 outline-none min-w-0"
                autoFocus
              />
              <button onClick={() => handleRename(p.id)} className="text-green-500"><Check className="w-3.5 h-3.5" /></button>
              <button onClick={() => setEditingId(null)} className="text-vv-textMuted"><X className="w-3.5 h-3.5" /></button>
            </div>
          ) : (
            <p className="text-[13px] text-ink truncate font-medium leading-tight">{p.name || p.productUrl}</p>
          )}
          <p className="text-[10px] text-vv-textMuted mt-0.5">{new Date(p.createdAt).toLocaleDateString('vi-VN')}</p>
        </div>

        {/* Desktop: full actions on hover */}
        <div className="hidden md:flex items-center gap-0.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => { setEditingId(p.id); setEditName(p.name || ''); }} className="p-1 rounded hover:bg-surface-soft text-vv-textMuted" title="Đổi tên"><Pencil className="w-3 h-3" /></button>
          <button onClick={() => copyLink(p)} className="p-1 rounded hover:bg-surface-soft text-vv-textMuted" title="Copy link">
            {copiedId === p.id ? <Check className="w-3 h-3 text-vv-success" /> : <Copy className="w-3 h-3" />}
          </button>
          <a href={p.affiliateUrl || p.productUrl} target="_blank" rel="noopener noreferrer" className="p-1 rounded hover:bg-surface-soft text-vv-textMuted" title="Mở link"><ExternalLink className="w-3 h-3" /></a>
          <button onClick={() => handleDelete(p.id)} className="p-1 rounded hover:bg-surface-soft text-vv-textMuted hover:text-vv-error" title="Xóa"><Trash2 className="w-3 h-3" /></button>
        </div>

        {/* Mobile: add-to-collection + copy + link */}
        <div className="flex md:hidden items-center gap-0.5 flex-shrink-0">
          <button
            onClick={() => setAddingProductId(p.id)}
            className="p-1.5 rounded-sm hover:bg-surface-soft text-vv-textMuted hover:text-vv-orange"
            title="Thêm vào bộ sưu tập"
          >
            <FolderOpen className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => copyLink(p)}
            className="p-1.5 rounded-sm hover:bg-surface-soft text-vv-textMuted"
          >
            {copiedId === p.id ? <Check className="w-3.5 h-3.5 text-vv-success" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <a
            href={p.affiliateUrl || p.productUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-sm hover:bg-surface-soft text-vv-textMuted"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    );
  };

  const renderCollectionItem = (c: CollectionData) => (
    <div key={c.id}>
      <div
        onDragOver={(e) => onDragOver(e, c.id)}
        onDragLeave={onDragLeave}
        onDrop={(e) => onDrop(e, c.id)}
        className={`flex items-center gap-2.5 p-2 rounded-md transition-all cursor-pointer ${
          dragOverCollectionId === c.id
            ? 'bg-surface-soft ring-2 ring-vv-orange scale-[1.01]'
            : 'hover:bg-surface-soft'
        }`}
        onClick={() => {
          if (expandedCollectionId === c.id) {
            setExpandedCollectionId(null);
            setCollectionDetail(null);
          } else {
            setExpandedCollectionId(c.id);
            loadCollectionDetail(c.id);
          }
        }}
      >
        <div className={`w-10 h-10 rounded-sm flex items-center justify-center flex-shrink-0 transition-colors ${
          dragOverCollectionId === c.id ? 'bg-surface-strong' : 'bg-surface-soft'
        }`}>
          <FolderOpen className={`w-4.5 h-4.5 ${dragOverCollectionId === c.id ? 'text-vv-orange' : 'text-vv-textMuted'}`} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-[13px] font-medium text-ink truncate">{c.title}</p>
            {c.isPublic ? <Globe className="w-3 h-3 text-vv-success flex-shrink-0" /> : <Lock className="w-3 h-3 text-vv-textMuted flex-shrink-0" />}
          </div>
          <p className="text-[10px] text-vv-textMuted mt-0.5">{c.itemCount ?? 0} sản phẩm</p>
        </div>

        <div className="flex items-center gap-0.5 flex-shrink-0">
          <button
            onClick={(e) => { e.stopPropagation(); copyShareLink(c.slug); }}
            className="p-1.5 rounded-sm hover:bg-surface-soft text-vv-textMuted"
            title="Copy link"
          >
            {copiedSlug === c.slug ? <Check className="w-3.5 h-3.5 text-vv-success" /> : <Share2 className="w-3.5 h-3.5" />}
          </button>
          <ChevronDown className={`w-3.5 h-3.5 text-vv-textMuted transition-transform ${expandedCollectionId === c.id ? 'rotate-180' : ''}`} />
        </div>
      </div>

      {/* Expanded items */}
      {expandedCollectionId === c.id && (
        <div className="ml-3 mt-1 mb-2 pl-3 border-l-2 border-hairline-soft space-y-0.5">
          {loadingDetail ? (
            <div className="flex justify-center py-3"><Loader2 className="w-4 h-4 animate-spin text-vv-textMuted" /></div>
          ) : !collectionDetail?.items?.length ? (
            <p className="text-[11px] text-vv-textMuted py-2">Chưa có sản phẩm</p>
          ) : (
            collectionDetail.items.map((item) => (
              <div key={item.id} className="flex items-center gap-2 py-1.5 px-1 rounded-sm hover:bg-surface-soft group/item">
                {item.savedProduct.imageUrl ? (
                  <img src={item.savedProduct.imageUrl} alt="" className="w-7 h-7 rounded object-cover flex-shrink-0 bg-surface-soft" />
                ) : (
                  <div className={`w-7 h-7 rounded flex items-center justify-center flex-shrink-0 text-[8px] font-bold ${(platformStyle[item.savedProduct.platform] || platformStyle.shopee).color}`}>
                    {(platformStyle[item.savedProduct.platform] || platformStyle.shopee).label.charAt(0)}
                  </div>
                )}
                <p className="text-[11px] text-ink truncate flex-1">{item.savedProduct.name}</p>
                <button
                  onClick={(e) => { e.stopPropagation(); handleRemoveItem(c.id, item.id); }}
                  className="p-0.5 rounded hover:bg-surface-soft text-vv-textMuted hover:text-vv-error opacity-0 group-hover/item:opacity-100 md:opacity-0 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="bg-canvas backdrop-blur rounded-md border border-hairline-soft shadow-card">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-hairline-soft">
        <div className="flex items-center gap-2 min-w-0">
          <Package className="w-4 h-4 text-vv-orange flex-shrink-0" />
          <span className="text-sm font-semibold text-ink truncate">Sản phẩm & Bộ sưu tập</span>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Link href="/saved" className="text-xs text-vv-orange hover:text-vv-orangeHover font-medium whitespace-nowrap">Xem tất cả</Link>
          <button onClick={() => setExpanded(false)} className="p-1 rounded hover:bg-surface-soft text-vv-textMuted"><ChevronUp className="w-4 h-4" /></button>
        </div>
      </div>

      {/* ===== MOBILE LAYOUT: List + ⋯ menu ===== */}
      <div className="md:hidden">
        <div className="divide-y divide-hairline-soft">
          {/* Products list */}
          {loadingProducts ? (
            <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-vv-textMuted" /></div>
          ) : products.length === 0 ? (
            <div className="text-center py-6 text-vv-textMuted px-4">
              <Package className="w-6 h-6 mx-auto mb-1.5 opacity-30" />
              <p className="text-xs">Tạo link nhận hạt gạo để tự động lưu</p>
            </div>
          ) : (
            <div className="max-h-[290px] overflow-y-auto">
            {products.map((p) => {
              const ps = platformStyle[p.platform] || platformStyle.shopee;
              return (
                <div key={p.id} className="relative">
                  <div className="flex items-center gap-3 px-4 py-3 active:bg-surface-soft transition-colors">
                    {/* Thumbnail */}
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} className="w-11 h-11 rounded-md object-cover flex-shrink-0 bg-surface-soft" />
                    ) : (
                      <div className={`w-11 h-11 rounded-md flex items-center justify-center flex-shrink-0 ${ps.color}`}>
                        <Package className="w-5 h-5" />
                      </div>
                    )}
                    {/* Name + meta */}
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-ink truncate">{p.name || 'Sản phẩm'}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${ps.color}`}>{ps.label}</span>
                        <span className="text-[10px] text-vv-textMuted">{new Date(p.createdAt).toLocaleDateString('vi-VN')}</span>
                      </div>
                    </div>
                    {/* ⋯ button */}
                    <button
                      onClick={(e) => {
                        if (activeProductMenu === p.id) {
                          setActiveProductMenu(null);
                          setMenuPosition(null);
                        } else {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const menuHeight = 200; // approximate menu height
                          const spaceBelow = window.innerHeight - rect.bottom;
                          const right = window.innerWidth - rect.right;
                          if (spaceBelow < menuHeight) {
                            // Show above
                            setMenuPosition({ bottom: window.innerHeight - rect.top + 4, right });
                          } else {
                            // Show below
                            setMenuPosition({ top: rect.bottom + 4, right });
                          }
                          setActiveProductMenu(p.id);
                        }
                      }}
                      className="flex-shrink-0 p-1.5 rounded-sm active:bg-surface-soft"
                    >
                      <MoreHorizontal className="w-5 h-5 text-vv-textMuted" />
                    </button>
                  </div>

                </div>
              );
            })}
            </div>
          )}

          {/* Popover dropdown — rendered via portal to escape transform ancestors */}
          {activeProductMenu && menuPosition && typeof document !== 'undefined' && createPortal(
            <>
              <div className="fixed inset-0 z-[9998]" onClick={() => { setActiveProductMenu(null); setMenuPosition(null); }} />
              <div 
                className="fixed z-[9999] w-48 bg-canvas rounded-md shadow-card border border-hairline-soft overflow-hidden"
                style={{ 
                  ...(menuPosition.top !== undefined ? { top: menuPosition.top } : {}),
                  ...(menuPosition.bottom !== undefined ? { bottom: menuPosition.bottom } : {}),
                  right: menuPosition.right 
                }}
              >
                {(() => {
                  const p = products.find(pr => pr.id === activeProductMenu);
                  if (!p) return null;
                  return (
                    <>
                      <button
                        onClick={() => { copyLink(p); setActiveProductMenu(null); setMenuPosition(null); }}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left text-[13px] text-ink active:bg-surface-soft"
                      >
                        <Copy className="w-4 h-4 text-vv-textMuted" /> Copy link nhận hạt gạo
                      </button>
                      <button
                        onClick={() => { setAddingProductId(p.id); setActiveProductMenu(null); setMenuPosition(null); }}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left text-[13px] text-ink active:bg-surface-soft"
                      >
                        <FolderOpen className="w-4 h-4 text-vv-textMuted" /> Thêm vào bộ sưu tập
                      </button>
                      <a
                        href={p.affiliateUrl || p.productUrl || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => { setActiveProductMenu(null); setMenuPosition(null); }}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 text-[13px] text-ink active:bg-surface-soft"
                      >
                        <ExternalLink className="w-4 h-4 text-vv-textMuted" /> Mở sản phẩm
                      </a>
                      <div className="h-px bg-hairline-soft mx-2" />
                      <button
                        onClick={() => { handleDelete(p.id); setActiveProductMenu(null); setMenuPosition(null); }}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left text-[13px] text-vv-error active:bg-surface-soft"
                      >
                        <Trash2 className="w-4 h-4 text-vv-error" /> Xóa
                      </button>
                    </>
                  );
                })()}
              </div>
            </>,
            document.body
          )}

          {/* See more link */}
          {totalProducts > products.length && (
            <Link href="/saved" className="flex items-center justify-center gap-1.5 py-3 text-xs text-vv-orange font-medium active:bg-surface-soft">
              Xem tất cả {totalProducts} sản phẩm
              <ChevronDown className="w-3.5 h-3.5 -rotate-90" />
            </Link>
          )}
        </div>

        {/* Divider */}
        <div className="h-2 bg-surface-soft" />

        {/* Collections */}
        <div className="px-4 py-3">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-vv-textMuted uppercase tracking-wide">Bộ sưu tập ({collections.length})</span>
            <Link href="/saved" className="text-[11px] text-vv-orange font-medium">Quản lý →</Link>
          </div>

          {loadingCollections ? (
            <div className="flex justify-center py-4"><Loader2 className="w-4 h-4 animate-spin text-vv-textMuted" /></div>
          ) : collections.length === 0 ? (
            <Link href="/saved" className="flex items-center gap-3 p-3 rounded-md bg-surface-soft border border-hairline-soft">
              <div className="w-9 h-9 rounded-sm bg-surface-strong flex items-center justify-center"><Plus className="w-4 h-4 text-vv-orange" /></div>
              <div>
                <p className="text-xs font-medium text-vv-orange">Tạo bộ sưu tập</p>
                <p className="text-[10px] text-vv-textMuted">Nhóm sản phẩm & chia sẻ với bạn bè</p>
              </div>
            </Link>
          ) : (
            <div className="space-y-1">
              {collections.slice(0, 3).map((c) => (
                <Link
                  key={c.id}
                  href={`/c/${c.slug}`}
                  className="flex items-center gap-3 p-2.5 rounded-md active:bg-surface-soft transition-colors"
                >
                  <div className="w-9 h-9 rounded-sm bg-surface-soft flex items-center justify-center flex-shrink-0">
                    <FolderOpen className="w-4 h-4 text-vv-textMuted" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[13px] font-medium text-ink truncate">{c.title}</p>
                      {c.isPublic && <Globe className="w-2.5 h-2.5 text-vv-success flex-shrink-0" />}
                    </div>
                    <p className="text-[10px] text-vv-textMuted">{c.itemCount ?? 0} sản phẩm</p>
                  </div>
                  <button
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); copyShareLink(c.slug); }}
                    className="flex-shrink-0 p-1.5 -mr-1 rounded-sm active:bg-surface-soft"
                  >
                    {copiedSlug === c.slug ? (
                      <span className="text-[10px] text-vv-success font-medium">Đã copy!</span>
                    ) : (
                      <Share2 className="w-3.5 h-3.5 text-vv-textMuted" />
                    )}
                  </button>
                </Link>
              ))}
              {collections.length > 3 && (
                <Link href="/saved" className="block text-center text-[11px] text-vv-orange font-medium py-1.5">+{collections.length - 3} bộ sưu tập khác</Link>
              )}
            </div>
          )}
        </div>
      </div>



      {/* ===== MOBILE: Add to Collection Sheet ===== */}
      {addingProductId && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/30" onClick={() => setAddingProductId(null)} />
          <div className="absolute bottom-0 left-0 right-0 bg-canvas rounded-t-md shadow-card max-h-[55vh] flex flex-col pb-[env(safe-area-inset-bottom)]">
            <div className="px-5 pt-5 pb-3 border-b border-hairline-soft">
              <h3 className="text-sm font-semibold text-ink">Thêm vào bộ sưu tập</h3>
              <p className="text-[11px] text-vv-textMuted mt-0.5 truncate">{products.find((p) => p.id === addingProductId)?.name}</p>
            </div>
            <div className="flex-1 overflow-y-auto py-2">
              {collections.length === 0 ? (
                <div className="text-center py-8 text-vv-textMuted">
                  <FolderOpen className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-xs">Chưa có bộ sưu tập</p>
                </div>
              ) : (
                collections.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleAddToCollection(c.id, addingProductId)}
                    className="w-full flex items-center gap-3 px-5 py-3 active:bg-surface-soft text-left transition-colors"
                  >
                    <div className="w-9 h-9 rounded-md bg-surface-soft flex items-center justify-center flex-shrink-0">
                      <FolderOpen className="w-4 h-4 text-vv-orange" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-ink truncate">{c.title}</p>
                      <p className="text-[10px] text-vv-textMuted">{c.itemCount ?? 0} sản phẩm</p>
                    </div>
                    <Plus className="w-4 h-4 text-vv-textMuted" />
                  </button>
                ))
              )}
            </div>
            <div className="px-4 pb-4 pt-2 border-t border-hairline-soft">
              <button
                onClick={() => setAddingProductId(null)}
                className="w-full py-3 rounded-md bg-surface-soft text-sm font-medium text-ink active:bg-surface-strong"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== DESKTOP LAYOUT: 2-column ===== */}
      <div className="hidden md:grid md:grid-cols-2 md:divide-x divide-hairline-soft">
        {/* LEFT: Link History */}
        <div className="p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-vv-textMuted uppercase tracking-wide">Lịch sử link ({totalProducts})</h3>
          </div>
          {loadingProducts ? (
            <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-vv-textMuted" /></div>
          ) : products.length === 0 ? (
            <div className="text-center py-6 text-vv-textMuted">
              <Package className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-xs">Tạo link nhận hạt gạo để tự động lưu</p>
            </div>
          ) : (
            <div className="space-y-0.5 max-h-[280px] overflow-y-auto pr-1 scrollbar-thin">
              {products.map((p) => renderProductItem(p))}
            </div>
          )}
          {totalProducts > products.length && (
            <Link href="/saved" className="block text-center text-xs text-vv-orange hover:text-vv-orangeHover mt-2 py-1">Xem thêm {totalProducts - products.length} sản phẩm →</Link>
          )}
        </div>

        {/* RIGHT: Collections */}
        <div className="p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-vv-textMuted uppercase tracking-wide">Bộ sưu tập ({collections.length})</h3>
            <button onClick={() => setShowCreateForm(!showCreateForm)} className="flex items-center gap-1 text-xs text-vv-orange hover:text-vv-orangeHover font-medium"><Plus className="w-3 h-3" />Tạo</button>
          </div>
          {showCreateForm && (
            <div className="flex gap-1.5 mb-2">
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleCreateCollection(); if (e.key === 'Escape') { setShowCreateForm(false); setNewTitle(''); } }}
                placeholder="Tên bộ sưu tập..."
                className="flex-1 text-xs border rounded-sm px-2.5 py-1.5 focus:ring-1 focus:ring-vv-orange outline-none"
                autoFocus
              />
              <button onClick={handleCreateCollection} disabled={!newTitle.trim()} className="px-3 py-1.5 bg-vv-orange text-white rounded-sm text-xs font-medium hover:bg-vv-orangeHover disabled:opacity-50 transition-colors">Tạo</button>
            </div>
          )}
          {loadingCollections ? (
            <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-vv-textMuted" /></div>
          ) : collections.length === 0 ? (
            <div className="text-center py-6 text-vv-textMuted">
              <FolderOpen className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-xs">Tạo bộ sưu tập và kéo thả sản phẩm vào</p>
            </div>
          ) : (
            <div className="space-y-0.5 max-h-[320px] overflow-y-auto pr-1 scrollbar-thin">
              {collections.map((c) => renderCollectionItem(c))}
            </div>
          )}
          {draggingProductId && collections.length > 0 && (
            <div className="mt-2 text-center text-[10px] text-vv-orange font-medium animate-pulse">↓ Thả vào bộ sưu tập để thêm</div>
          )}
        </div>
      </div>
    </div>
  );
}
