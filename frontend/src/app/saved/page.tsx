'use client';

import { useState, useEffect, useCallback, DragEvent } from 'react';
import Link from 'next/link';
import {
  Package,
  FolderOpen,
  Plus,
  Pencil,
  Trash2,
  Share2,
  Copy,
  Check,
  ExternalLink,
  Eye,
  Globe,
  Lock,
  Loader2,
  ChevronDown,
  X,
  ShoppingBag,
  GripVertical,
  MoreHorizontal,
} from 'lucide-react';
import api from '@/lib/api';
import { showToast } from '@/components/Toast';
import { getErrorMessage } from '@/lib/api';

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

/* ===== Platform config ===== */
const platformStyle: Record<string, { label: string; bg: string; text: string }> = {
  shopee: { label: 'Shopee', bg: 'bg-orange-100', text: 'text-orange-700' },
  lazada: { label: 'Lazada', bg: 'bg-blue-100', text: 'text-blue-700' },
  tiki: { label: 'Tiki', bg: 'bg-sky-100', text: 'text-sky-700' },
  tiktok: { label: 'TikTok', bg: 'bg-gray-900', text: 'text-white' },
};

export default function SavedPage() {
  const [tab, setTab] = useState<'products' | 'collections'>('products');

  // Products
  const [products, setProducts] = useState<SavedProduct[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [productPage, setProductPage] = useState(1);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [filterPlatform, setFilterPlatform] = useState('');

  // Collections
  const [collections, setCollections] = useState<CollectionData[]>([]);
  const [loadingCollections, setLoadingCollections] = useState(true);

  // Editing
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');

  // Create collection modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newSlug, setNewSlug] = useState('');

  // Add to collection dropdown
  const [addingProductId, setAddingProductId] = useState<number | null>(null);

  // Collection detail
  const [selectedCollection, setSelectedCollection] = useState<CollectionData | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Copied state
  const [copiedSlug, setCopiedSlug] = useState('');

  // Mobile popover menu
  const [mobileMenuId, setMobileMenuId] = useState<number | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number } | null>(null);

  // Drag & Drop
  const [draggingProductId, setDraggingProductId] = useState<number | null>(null);
  const [dragOverCollectionId, setDragOverCollectionId] = useState<number | null>(null);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [collectionsError, setCollectionsError] = useState<string | null>(null);

  /* ===== Fetch ===== */
  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    setProductsError(null);
    try {
      const url = `/saved-products?page=${productPage}&limit=10${filterPlatform ? `&platform=${filterPlatform}` : ''}`;
      const { data } = await api.get(url);
      const payload = data?.data || data;
      const nextProducts = Array.isArray(payload?.products)
        ? payload.products
        : Array.isArray(payload?.items)
          ? payload.items
          : Array.isArray(payload)
            ? payload
            : [];
      setProducts(nextProducts);
      setTotalProducts(Number(payload?.total ?? payload?.count ?? nextProducts.length) || 0);
    } catch (error) {
      const message = getErrorMessage(error, 'Không thể tải sản phẩm đã lưu');
      setProducts([]);
      setTotalProducts(0);
      setProductsError(message);
      showToast(message, 'error');
    } finally {
      setLoadingProducts(false);
    }
  }, [productPage, filterPlatform]);

  const fetchCollections = useCallback(async () => {
    setLoadingCollections(true);
    setCollectionsError(null);
    try {
      const { data } = await api.get('/collections/my');
      const payload = data?.data || data;
      const nextCollections = Array.isArray(payload?.collections)
        ? payload.collections
        : Array.isArray(payload?.items)
          ? payload.items
          : Array.isArray(payload)
            ? payload
            : [];
      setCollections(nextCollections);
    } catch (error) {
      const message = getErrorMessage(error, 'Không thể tải bộ sưu tập');
      setCollections([]);
      setCollectionsError(message);
      showToast(message, 'error');
    } finally {
      setLoadingCollections(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    fetchCollections();
  }, [fetchCollections]);

  /* ===== Actions ===== */
  const handleRename = async (id: number) => {
    if (!editName.trim()) return;
    try {
      await api.patch(`/saved-products/${id}`, { name: editName.trim() });
      setEditingId(null);
      fetchProducts();
      showToast('Đã đổi tên sản phẩm', 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể đổi tên sản phẩm'), 'error');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!confirm('Xóa sản phẩm này?')) return;
    try {
      await api.delete(`/saved-products/${id}`);
      fetchProducts();
      showToast('Đã xoá sản phẩm đã lưu', 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể xoá sản phẩm'), 'error');
    }
  };

  const handleCreateCollection = async () => {
    if (!newTitle.trim()) return;
    try {
      await api.post('/collections', {
        title: newTitle.trim(),
        description: newDesc.trim() || undefined,
        slug: newSlug.trim() || undefined,
      });
      setShowCreateModal(false);
      setNewTitle('');
      setNewDesc('');
      setNewSlug('');
      fetchCollections();
      showToast('Đã tạo bộ sưu tập', 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể tạo bộ sưu tập. Slug có thể đã tồn tại.'), 'error');
    }
  };

  const handleDeleteCollection = async (id: number) => {
    if (!confirm('Xóa bộ sưu tập này?')) return;
    try {
      await api.delete(`/collections/${id}`);
      if (selectedCollection?.id === id) setSelectedCollection(null);
      fetchCollections();
      showToast('Đã xoá bộ sưu tập', 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể xoá bộ sưu tập'), 'error');
    }
  };

  const toggleVisibility = async (id: number, currentPublic: boolean) => {
    try {
      await api.patch(`/collections/${id}`, { isPublic: !currentPublic });
      setCollections((prev) =>
        prev.map((c) => (c.id === id ? { ...c, isPublic: !currentPublic } : c)),
      );
      showToast(!currentPublic ? 'Bộ sưu tập đã công khai' : 'Bộ sưu tập đã chuyển riêng tư', 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể đổi trạng thái bộ sưu tập'), 'error');
    }
  };

  const handleAddToCollection = async (collectionId: number, productId: number) => {
    try {
      await api.post(`/collections/${collectionId}/items`, { savedProductId: productId });
      setAddingProductId(null);
      fetchCollections();
      if (selectedCollection?.id === collectionId) loadCollectionDetail(collectionId);
      showToast('Đã thêm vào bộ sưu tập', 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Sản phẩm đã có trong bộ sưu tập'), 'warning');
    }
  };

  const handleRemoveItem = async (collectionId: number, itemId: number) => {
    try {
      await api.delete(`/collections/${collectionId}/items/${itemId}`);
      loadCollectionDetail(collectionId);
      fetchCollections();
      showToast('Đã xoá khỏi bộ sưu tập', 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể xoá sản phẩm khỏi bộ sưu tập'), 'error');
    }
  };

  const loadCollectionDetail = async (id: number) => {
    setLoadingDetail(true);
    try {
      const { data } = await api.get(`/collections/${id}`);
      setSelectedCollection(data?.data || data);
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể tải chi tiết bộ sưu tập'), 'error');
    } finally {
      setLoadingDetail(false);
    }
  };

  const copyShareLink = (slug: string) => {
    navigator.clipboard.writeText(`https://vunven.vn/c/${slug}`);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(''), 2000);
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

  const onDrop = async (e: DragEvent, collectionId: number) => {
    e.preventDefault();
    const productId = Number(e.dataTransfer.getData('productId'));
    if (productId) {
      await handleAddToCollection(collectionId, productId);
    }
    setDragOverCollectionId(null);
    setDraggingProductId(null);
  };

  /* ===== Render ===== */
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="mx-auto max-w-[1280px] px-4 py-6 space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-display-lg text-ink">
              Sản phẩm đã lưu
            </h1>
            <p className="mt-2 max-w-2xl text-body-md text-vv-textMuted">
              Giữ lại món muốn mua, gom thành danh sách và quay lại săn hạt gạo khi giá đẹp.
            </p>
          </div>
          <div className="grid grid-cols-2 overflow-hidden rounded-md border border-hairline bg-surface-soft text-sm">
            <div className="border-r border-hairline px-4 py-2">
              <p className="text-caption text-vv-textMuted">Sản phẩm</p>
              <p className="text-title-md text-ink">{totalProducts}</p>
            </div>
            <div className="px-4 py-2">
              <p className="text-caption text-vv-textMuted">Bộ sưu tập</p>
              <p className="text-title-md text-ink">{collections.length}</p>
            </div>
          </div>
        </div>

        {(productsError || collectionsError) && (
          <div className="rounded-md border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <p className="font-semibold">Có lỗi khi tải dữ liệu đã lưu.</p>
            <p className="mt-1">{productsError || collectionsError}</p>
            <button
              onClick={() => { fetchProducts(); fetchCollections(); }}
              className="mt-2 rounded-full bg-canvas px-3 py-1.5 text-xs font-bold text-red-600 shadow-card"
            >
              Thử tải lại
            </button>
          </div>
        )}

        {/* ===== MOBILE TABS (lg:hidden) ===== */}
        <div className="lg:hidden">
          <div className="flex gap-2 p-1 bg-canvas rounded-md shadow-card border border-hairline mb-4">
            <button
              onClick={() => setTab('products')}
              className={`flex-1 py-2.5 px-4 rounded-sm text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                tab === 'products'
                  ? 'bg-vv-orange text-on-primary shadow-card'
                  : 'text-vv-textMuted'
              }`}
            >
              <Package className="w-4 h-4" />
              Sản phẩm ({totalProducts})
            </button>
            <button
              onClick={() => setTab('collections')}
              className={`flex-1 py-2.5 px-4 rounded-sm text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                tab === 'collections'
                  ? 'bg-vv-orange text-on-primary shadow-card'
                  : 'text-vv-textMuted'
              }`}
            >
              <FolderOpen className="w-4 h-4" />
              Bộ sưu tập ({collections.length})
            </button>
          </div>

          {/* --- Mobile Products --- */}
          {tab === 'products' && (
            <div className="space-y-3">
              {/* Filter pills */}
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {['', 'shopee', 'lazada', 'tiki', 'tiktok'].map((p) => (
                  <button
                    key={p}
                    onClick={() => { setFilterPlatform(p); setProductPage(1); }}
                    className={`px-3.5 py-1.5 rounded-full text-button-sm font-medium transition-all whitespace-nowrap ${
                      filterPlatform === p
                        ? 'bg-vv-orange text-on-primary shadow-card'
                        : 'bg-canvas border border-hairline text-vv-textMuted'
                    }`}
                  >
                    {p ? (platformStyle[p]?.label || p) : 'Tất cả'}
                  </button>
                ))}
              </div>

              {loadingProducts ? (
                <div className="text-center py-12"><Loader2 className="w-6 h-6 animate-spin mx-auto text-vv-textMuted" /></div>
              ) : products.length === 0 ? (
                <div className="text-center py-12 text-vv-textMuted bg-canvas rounded-md border border-hairline">
                  <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="font-medium text-ink">Chưa có sản phẩm nào</p>
                  <p className="text-sm mt-1">Tạo link nhận hạt gạo để tự động lưu</p>
                </div>
              ) : (
                <div className="bg-canvas rounded-md border border-hairline shadow-card divide-y divide-hairline">
                  {products.map((p) => {
                    const ps = platformStyle[p.platform] || platformStyle.shopee;
                    return (
                      <div key={p.id} className="flex items-center gap-3 px-3 py-2.5">
                        {/* Thumbnail */}
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.name} className="w-12 h-12 rounded-sm object-cover flex-shrink-0 bg-surface-soft" />
                        ) : (
                          <div className={`w-12 h-12 rounded-sm flex items-center justify-center flex-shrink-0 ${ps.bg}`}>
                            <Package className="w-5 h-5" />
                          </div>
                        )}
                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          {editingId === p.id ? (
                            <div className="flex gap-1.5">
                              <input
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleRename(p.id)}
                                className="flex-1 text-sm border border-hairline rounded-sm px-2 py-1 focus:ring-1 focus:ring-vv-orange outline-none"
                                autoFocus
                              />
                              <button onClick={() => handleRename(p.id)} className="text-vv-sprout"><Check className="w-4 h-4" /></button>
                              <button onClick={() => setEditingId(null)} className="text-vv-textMuted"><X className="w-4 h-4" /></button>
                            </div>
                          ) : (
                            <>
                              <p className="text-sm font-medium text-ink truncate">{p.name || 'Sản phẩm'}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${ps.bg} ${ps.text}`}>{ps.label}</span>
                                <span className="text-[11px] text-vv-textMuted">{new Date(p.createdAt).toLocaleDateString('vi-VN')}</span>
                              </div>
                            </>
                          )}
                        </div>
                        {/* ⋯ menu button */}
                        <button
                          onClick={(e) => {
                            if (mobileMenuId === p.id) {
                              setMobileMenuId(null); setMenuPos(null);
                            } else {
                              const rect = e.currentTarget.getBoundingClientRect();
                              setMenuPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
                              setMobileMenuId(p.id);
                            }
                          }}
                        className="p-2 -mr-1 rounded-full text-vv-textMuted active:bg-surface-soft flex-shrink-0"
                        >
                          <MoreHorizontal className="w-5 h-5" />
                        </button>

                        {/* Fixed popover */}
                        {mobileMenuId === p.id && menuPos && (
                          <>
                            <div className="fixed inset-0 z-[9998]" onClick={() => { setMobileMenuId(null); setMenuPos(null); }} />
                            <div className="fixed z-[9999] w-48 bg-canvas rounded-md shadow-card border border-hairline overflow-hidden" style={{ top: menuPos.top, right: menuPos.right }}>
                              <button
                                onClick={() => { setEditingId(p.id); setEditName(p.name || ''); setMobileMenuId(null); setMenuPos(null); }}
                                className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left text-[13px] text-ink active:bg-surface-soft"
                              >
                                <Pencil className="w-4 h-4 text-vv-textMuted" /> Đổi tên
                              </button>
                              <button
                                onClick={() => { setAddingProductId(p.id); setMobileMenuId(null); setMenuPos(null); }}
                                className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left text-[13px] text-ink active:bg-surface-soft"
                              >
                                <FolderOpen className="w-4 h-4 text-vv-textMuted" /> Thêm vào bộ sưu tập
                              </button>
                              <a
                                href={p.affiliateUrl || p.productUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => { setMobileMenuId(null); setMenuPos(null); }}
                                className="w-full flex items-center gap-3 px-3.5 py-2.5 text-[13px] text-ink active:bg-surface-soft"
                              >
                                <ExternalLink className="w-4 h-4 text-vv-textMuted" /> Mở sản phẩm
                              </a>
                              <div className="h-px bg-hairline mx-2" />
                              <button
                                onClick={() => { handleDeleteProduct(p.id); setMobileMenuId(null); setMenuPos(null); }}
                                className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left text-[13px] text-red-500 active:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4 text-red-400" /> Xóa
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Pagination */}
              {totalProducts > 10 && (
                <div className="flex justify-center items-center gap-2 pt-2">
                  <button onClick={() => setProductPage((p) => Math.max(1, p - 1))} disabled={productPage === 1} className="px-4 py-2 text-sm rounded-full border border-hairline disabled:opacity-30">← Trước</button>
                  <span className="px-3 py-2 text-sm text-vv-textMuted">Trang {productPage}</span>
                  <button onClick={() => setProductPage((p) => p + 1)} disabled={products.length < 10} className="px-4 py-2 text-sm rounded-full border border-hairline disabled:opacity-30">Sau →</button>
                </div>
              )}
            </div>
          )}

          {/* --- Mobile Collections --- */}
          {tab === 'collections' && (
            <div className="space-y-3">
              <button
                onClick={() => setShowCreateModal(true)}
                className="w-full py-3 border-2 border-dashed border-vv-orange rounded-md text-vv-orange font-medium text-sm flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" /> Tạo bộ sưu tập mới
              </button>

              {loadingCollections ? (
                <div className="text-center py-12"><Loader2 className="w-6 h-6 animate-spin mx-auto text-vv-textMuted" /></div>
              ) : collections.length === 0 ? (
                <div className="text-center py-12 text-vv-textMuted bg-canvas rounded-md border border-hairline">
                  <FolderOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="font-medium text-ink">Chưa có bộ sưu tập</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {collections.map((c) => (
                    <div key={c.id} className="bg-canvas rounded-md border border-hairline shadow-card">
                      <div className="p-3.5 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-sm bg-vv-cream flex items-center justify-center flex-shrink-0">
                          <FolderOpen className="w-5 h-5 text-vv-orange" />
                        </div>
                        <div
                          className="flex-1 min-w-0 cursor-pointer"
                          onClick={() => selectedCollection?.id === c.id ? setSelectedCollection(null) : loadCollectionDetail(c.id)}
                        >
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-ink truncate">{c.title}</h3>
                            <button
                              onClick={(e) => { e.stopPropagation(); toggleVisibility(c.id, c.isPublic); }}
                              className={`flex-shrink-0 ${c.isPublic ? 'text-vv-sprout' : 'text-vv-textMuted'}`}
                            >
                              {c.isPublic ? <Globe className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                          <p className="text-xs text-vv-textMuted mt-0.5">{(c as any).itemCount ?? 0} sản phẩm · {c.viewCount} lượt xem</p>
                        </div>
                        {/* Actions */}
                        <div className="flex items-center gap-0.5 flex-shrink-0">
                          <button onClick={() => copyShareLink(c.slug)} className="p-1.5 text-vv-textMuted active:text-vv-sprout">
                            {copiedSlug === c.slug ? <Check className="w-4 h-4 text-vv-sprout" /> : <Share2 className="w-4 h-4" />}
                          </button>
                          <Link href={`/c/${c.slug}`} target="_blank" className="p-1.5 text-vv-textMuted active:text-blue-500">
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                          <button onClick={() => handleDeleteCollection(c.id)} className="p-1.5 text-vv-textMuted active:text-red-500">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Expanded detail */}
                      {selectedCollection?.id === c.id && (
                        <div className="border-t border-hairline p-3 bg-surface-soft">
                          {loadingDetail ? (
                            <div className="text-center py-4"><Loader2 className="w-5 h-5 animate-spin mx-auto text-vv-textMuted" /></div>
                          ) : !selectedCollection.items?.length ? (
                            <p className="text-sm text-vv-textMuted text-center py-4">Chưa có sản phẩm</p>
                          ) : (
                            <div className="grid grid-cols-3 gap-2">
                              {selectedCollection.items.map((item) => (
                                <div key={item.id} className="bg-canvas rounded-sm overflow-hidden border border-hairline group relative">
                                  <div className="aspect-square bg-surface-soft">
                                    {item.savedProduct.imageUrl ? (
                                      <img src={item.savedProduct.imageUrl} alt={item.savedProduct.name || 'Sản phẩm đã lưu'} className="w-full h-full object-cover" />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center"><Package className="w-5 h-5 text-vv-textMuted" /></div>
                                    )}
                                  </div>
                                  <button onClick={() => handleRemoveItem(c.id, item.id)} className="absolute top-1 right-1 p-1 rounded-full bg-black/50 text-on-primary opacity-0 group-hover:opacity-100 hover:bg-red-500">
                                    <X className="w-3 h-3" />
                                  </button>
                                  <p className="p-1.5 text-[11px] text-vv-textMuted line-clamp-2">{item.savedProduct.name}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>{/* end mobile */}

        {/* ===== DESKTOP 2-COLUMN LAYOUT (hidden lg:grid) ===== */}
        <div className="hidden lg:grid lg:grid-cols-[minmax(0,1fr),360px] lg:gap-6">

          {/* LEFT: Products */}
          <div className="space-y-4">
            {/* Drag hint */}
            <p className="flex items-center gap-2 rounded-sm border border-hairline bg-canvas px-3 py-2 text-xs text-vv-textMuted">
              <GripVertical className="w-3.5 h-3.5" />
              Kéo thả sản phẩm vào bộ sưu tập bên phải để thêm nhanh
            </p>

            {/* Platform filter */}
            <div className="flex gap-2">
              {['', 'shopee', 'lazada', 'tiki', 'tiktok'].map((p) => (
                <button
                  key={p}
                  onClick={() => { setFilterPlatform(p); setProductPage(1); }}
                  className={`px-4 py-2 rounded-full text-button-sm font-medium transition-all ${
                    filterPlatform === p
                      ? 'bg-vv-orange text-on-primary shadow-card'
                      : 'bg-canvas border border-hairline text-vv-textMuted hover:border-vv-orange hover:bg-vv-cream'
                  }`}
                >
                  {p ? (platformStyle[p]?.label || p) : 'Tất cả'}
                </button>
              ))}
            </div>

            {loadingProducts ? (
              <div className="text-center py-16 text-vv-textMuted"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-3" /><p className="text-sm">Đang tải...</p></div>
            ) : products.length === 0 ? (
              <div className="rounded-md border border-hairline bg-canvas py-16 text-center text-vv-textMuted">
                <Package className="mx-auto mb-4 h-10 w-10 opacity-30" />
                <p className="font-medium text-ink">Chưa có sản phẩm nào</p>
                <p className="text-sm mt-1">Tạo link nhận hạt gạo để tự động lưu sản phẩm</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 desktop:grid-cols-4">
                {products.map((p) => {
                  const ps = platformStyle[p.platform] || platformStyle.shopee;
                  return (
                    <div
                      key={p.id}
                      draggable
                      onDragStart={(e) => onDragStart(e, p.id)}
                      onDragEnd={onDragEnd}
                      className={`group cursor-grab overflow-hidden rounded-md border border-hairline bg-canvas shadow-card transition-all hover:border-hairline active:cursor-grabbing ${
                        draggingProductId === p.id ? 'opacity-50 ring-2 ring-vv-orange scale-[0.97]' : ''
                      }`}
                    >
                      <div className="relative aspect-[4/3] bg-surface-soft">
                        <div className="absolute top-2 right-2 z-10 p-1 rounded bg-black/30 text-on-primary opacity-0 group-hover:opacity-100 transition-opacity">
                          <GripVertical className="w-3.5 h-3.5" />
                        </div>
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center"><Package className="w-10 h-10 text-vv-textMuted" /></div>
                        )}
                        <span className={`absolute left-2.5 top-2.5 rounded-sm px-2 py-1 text-[11px] font-bold shadow-card ${ps.bg} ${ps.text}`}>{ps.label}</span>
                      </div>
                      <div className="p-3">
                        {editingId === p.id ? (
                          <div className="flex gap-2 mb-2">
                            <input value={editName} onChange={(e) => setEditName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleRename(p.id)} className="flex-1 text-sm border border-hairline rounded-sm px-2 py-1.5 focus:ring-2 focus:ring-vv-orange outline-none" autoFocus />
                            <button onClick={() => handleRename(p.id)} className="p-1.5 rounded-sm bg-vv-sproutSoft text-vv-sprout"><Check className="w-4 h-4" /></button>
                            <button onClick={() => setEditingId(null)} className="p-1.5 rounded-sm bg-surface-soft text-vv-textMuted"><X className="w-4 h-4" /></button>
                          </div>
                        ) : (
                          <p className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-tight text-ink">{p.name}</p>
                        )}
                        <div className="flex items-center gap-0.5 mt-2 pt-2 border-t border-hairline">
                          <div className="flex items-center rounded-sm bg-surface-soft p-0.5">
                            <button onClick={() => { setEditingId(p.id); setEditName(p.name || ''); }} className="p-1.5 rounded-xs hover:bg-canvas hover:shadow-card text-vv-textMuted hover:text-ink transition-all" title="Đổi tên"><Pencil className="w-3.5 h-3.5" /></button>
                            <button onClick={() => setAddingProductId(addingProductId === p.id ? null : p.id)} className={`p-1.5 rounded-xs transition-all ${addingProductId === p.id ? 'bg-vv-cream text-vv-orange shadow-card' : 'hover:bg-canvas hover:shadow-card text-vv-textMuted hover:text-vv-orange'}`} title="Thêm BST"><FolderOpen className="w-3.5 h-3.5" /></button>
                            <a href={p.affiliateUrl || p.productUrl} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-xs hover:bg-canvas hover:shadow-card text-vv-textMuted hover:text-blue-500 transition-all" title="Mở link"><ExternalLink className="w-3.5 h-3.5" /></a>
                            <button onClick={() => handleDeleteProduct(p.id)} className="p-1.5 rounded-xs hover:bg-canvas hover:shadow-card text-vv-textMuted hover:text-red-500 transition-all" title="Xóa"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                          {/* Desktop dropdown for add-to-collection */}
                          {addingProductId === p.id && (
                            <div className="absolute left-0 top-full mt-1 bg-canvas rounded-md shadow-card border border-hairline py-1 z-20 w-48">
                              {collections.length === 0 ? (
                                <p className="px-3 py-2 text-xs text-vv-textMuted">Chưa có bộ sưu tập</p>
                              ) : collections.map((c) => (
                                <button key={c.id} onClick={() => handleAddToCollection(c.id, p.id)} className="w-full text-left px-3 py-2 text-sm hover:bg-vv-cream truncate text-ink">{c.title}</button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {totalProducts > 10 && (
              <div className="flex justify-center items-center gap-3 pt-4">
                <button onClick={() => setProductPage((p) => Math.max(1, p - 1))} disabled={productPage === 1} className="px-5 py-2.5 text-sm font-medium rounded-full border border-hairline disabled:opacity-30 hover:bg-surface-soft transition-colors">← Trước</button>
                <span className="px-4 py-2.5 text-sm text-vv-textMuted bg-surface-soft rounded-full">Trang {productPage}</span>
                <button onClick={() => setProductPage((p) => p + 1)} disabled={products.length < 10} className="px-5 py-2.5 text-sm font-medium rounded-full border border-hairline disabled:opacity-30 hover:bg-surface-soft transition-colors">Sau →</button>
              </div>
            )}
          </div>

          {/* RIGHT: Collections sidebar */}
          <div className="sticky top-6 self-start space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-vv-textMuted uppercase tracking-wider">
              <FolderOpen className="w-4 h-4" />
              Bộ sưu tập ({collections.length})
            </h2>

            {draggingProductId && (
              <div className="flex items-center gap-2 text-xs text-vv-orange bg-vv-cream border border-vv-orange rounded-sm px-3 py-2 animate-pulse">
                <Package className="w-3.5 h-3.5" /> Thả vào bộ sưu tập bên dưới!
              </div>
            )}

            <button onClick={() => setShowCreateModal(true)} className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-vv-orange bg-canvas py-3 text-sm font-medium text-vv-orange transition-colors hover:bg-vv-cream">
              <Plus className="w-4 h-4" /> Tạo bộ sưu tập mới
            </button>

            {loadingCollections ? (
              <div className="text-center py-12"><Loader2 className="w-6 h-6 animate-spin mx-auto text-vv-textMuted" /></div>
            ) : collections.length === 0 ? (
              <div className="rounded-md border border-hairline bg-canvas py-12 text-center text-vv-textMuted">
                <FolderOpen className="mx-auto mb-3 h-10 w-10 opacity-30" />
                <p className="font-medium text-ink">Chưa có bộ sưu tập</p>
              </div>
            ) : (
              <div className="grid gap-3">
                {collections.map((c) => (
                  <div
                    key={c.id}
                    onDragOver={(e) => onDragOver(e, c.id)}
                    onDragLeave={onDragLeave}
                    onDrop={(e) => onDrop(e, c.id)}
                    className={`rounded-md bg-canvas p-4 shadow-card transition-all ${
                      dragOverCollectionId === c.id
                        ? 'border-2 border-vv-orange bg-vv-cream shadow-card scale-[1.02]'
                        : 'border border-hairline hover:shadow-card'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0 cursor-pointer" onClick={() => selectedCollection?.id === c.id ? setSelectedCollection(null) : loadCollectionDetail(c.id)}>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-ink truncate">{c.title}</h3>
                          <button onClick={(e) => { e.stopPropagation(); toggleVisibility(c.id, c.isPublic); }} className={`flex-shrink-0 ${c.isPublic ? 'text-vv-sprout' : 'text-vv-textMuted'}`}>
                            {c.isPublic ? <Globe className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                        {c.description && <p className="text-xs text-vv-textMuted mt-0.5 truncate">{c.description}</p>}
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-vv-textMuted">
                          <span>{(c as any).itemCount ?? 0} sản phẩm</span>
                          <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {c.viewCount}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 flex-shrink-0 ml-2">
                        <button onClick={() => copyShareLink(c.slug)} className="p-1.5 rounded-sm hover:bg-vv-sproutSoft text-vv-textMuted hover:text-vv-sprout">
                          {copiedSlug === c.slug ? <Check className="w-4 h-4 text-vv-sprout" /> : <Share2 className="w-4 h-4" />}
                        </button>
                        <Link href={`/c/${c.slug}`} target="_blank" className="p-1.5 rounded-sm hover:bg-blue-50 text-vv-textMuted hover:text-blue-500">
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        <button onClick={() => handleDeleteCollection(c.id)} className="p-1.5 rounded-sm hover:bg-red-50 text-vv-textMuted hover:text-red-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Expanded detail */}
                    {selectedCollection?.id === c.id && (
                      <div className="mt-3 pt-3 border-t border-hairline">
                        {loadingDetail ? (
                          <div className="text-center py-4"><Loader2 className="w-5 h-5 animate-spin mx-auto text-vv-textMuted" /></div>
                        ) : !selectedCollection.items?.length ? (
                          <p className="text-sm text-vv-textMuted text-center py-4">Chưa có sản phẩm. Kéo thả từ bên trái để thêm.</p>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            {selectedCollection.items.map((item) => (
                              <div key={item.id} className="rounded-sm bg-surface-soft overflow-hidden border border-hairline group">
                                <div className="relative aspect-[3/2] bg-surface-soft">
                                  {item.savedProduct.imageUrl ? (
                                    <img src={item.savedProduct.imageUrl} alt={item.savedProduct.name || 'Sản phẩm đã lưu'} className="w-full h-full object-cover" />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center"><Package className="w-5 h-5 text-vv-textMuted" /></div>
                                  )}
                                  <button onClick={() => handleRemoveItem(c.id, item.id)} className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/40 text-on-primary opacity-0 group-hover:opacity-100 hover:bg-red-500">
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                                <p className="p-2 text-xs font-medium text-ink line-clamp-2">{item.savedProduct.name}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>{/* end desktop 2-column */}

        {/* ===== MOBILE BOTTOM SHEET: Add to Collection ===== */}
        {addingProductId && (
          <div className="lg:hidden fixed inset-0 z-50">
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-scrim"
              onClick={() => setAddingProductId(null)}
            />
            {/* Sheet */}
            <div className="absolute bottom-0 left-0 right-0 bg-canvas rounded-t-lg shadow-card max-h-[60vh] flex flex-col animate-in slide-in-from-bottom duration-200">
              <div className="p-4 border-b border-hairline flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-ink">Thêm vào bộ sưu tập</h3>
                  <p className="text-xs text-vv-textMuted mt-0.5">
                    {products.find((p) => p.id === addingProductId)?.name?.substring(0, 40)}...
                  </p>
                </div>
                <button
                  onClick={() => setAddingProductId(null)}
                  className="p-1.5 rounded-full hover:bg-surface-soft"
                >
                  <X className="w-5 h-5 text-vv-textMuted" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-2">
                {collections.length === 0 ? (
                  <div className="text-center py-8 text-vv-textMuted">
                    <FolderOpen className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">Chưa có bộ sưu tập</p>
                  </div>
                ) : (
                  collections.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => handleAddToCollection(c.id, addingProductId)}
                      className="w-full text-left px-4 py-3 rounded-sm hover:bg-vv-cream active:bg-vv-cream flex items-center gap-3 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-sm bg-vv-cream flex items-center justify-center flex-shrink-0">
                        <FolderOpen className="w-5 h-5 text-vv-orange" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-ink truncate">{c.title}</p>
                        <p className="text-xs text-vv-textMuted">{(c as any).itemCount ?? 0} sản phẩm</p>
                      </div>
                      <Plus className="w-4 h-4 text-vv-textMuted" />
                    </button>
                  ))
                )}
              </div>
              <div className="p-3 border-t border-hairline">
                <button
                  onClick={() => { setAddingProductId(null); setShowCreateModal(true); }}
                  className="w-full py-2.5 border border-dashed border-vv-orange rounded-md text-vv-orange font-medium text-sm hover:bg-vv-cream flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Tạo bộ sưu tập mới
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===== CREATE COLLECTION MODAL ===== */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-scrim flex items-center justify-center z-50 p-4">
            <div className="bg-canvas rounded-md p-6 w-full max-w-md shadow-card">
              <h3 className="text-lg font-bold text-ink mb-4">Tạo bộ sưu tập mới</h3>
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-ink">Tên *</label>
                  <input
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="VD: Setup Gaming 2026"
                    className="w-full mt-1 px-3 py-2 border border-hairline rounded-sm text-sm focus:ring-2 focus:ring-vv-orange outline-none"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-ink">Mô tả</label>
                  <textarea
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Mô tả ngắn về bộ sưu tập..."
                    rows={2}
                    className="w-full mt-1 px-3 py-2 border border-hairline rounded-sm text-sm focus:ring-2 focus:ring-vv-orange outline-none resize-none"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-ink">
                    Slug <span className="text-vv-textMuted">(tùy chọn)</span>
                  </label>
                  <div className="flex items-center mt-1">
                    <span className="text-xs text-vv-textMuted mr-1">vunven.vn/c/</span>
                    <input
                      value={newSlug}
                      onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                      placeholder="setup-gaming"
                      className="flex-1 px-3 py-2 border border-hairline rounded-sm text-sm focus:ring-2 focus:ring-vv-orange outline-none font-mono"
                    />
                  </div>
                </div>
              </div>
              <div className="flex gap-2 mt-5">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2.5 border border-hairline rounded-full text-sm font-medium text-ink hover:bg-surface-soft"
                >
                  Hủy
                </button>
                <button
                  onClick={handleCreateCollection}
                  disabled={!newTitle.trim()}
                  className="flex-1 py-2.5 bg-vv-orange text-on-primary rounded-full text-sm font-medium hover:bg-vv-orangeHover disabled:opacity-50 transition-all"
                >
                  Tạo
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
