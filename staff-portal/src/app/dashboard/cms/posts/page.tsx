'use client';

import { useEffect, useState, useCallback, lazy, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import StaffLayout from '@/components/layout/StaffLayout';
import { cmsApi } from '@/lib/api';
import { ImageUpload } from '@/components/media/ImageUpload';
import {
  FileText,
  Plus,
  Edit,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  Search,
  Filter,
  Star,
  Calendar,
  AlertCircle,
} from 'lucide-react';

// Lazy load RichTextEditor
const RichTextEditor = lazy(() => import('@/components/editor/RichTextEditor'));

interface Post {
  postId: number;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  featuredImage?: string;
  type: 'blog' | 'press' | 'guide';
  status: 'draft' | 'published' | 'archived';
  categoryId?: number;
  category?: { categoryId: number; name: string };
  isFeatured: boolean;
  viewCount: number;
  createdAt: string;
  publishedAt?: string;
}

interface Category {
  categoryId: number;
  name: string;
  slug: string;
  type: string;
}

type PostType = 'blog' | 'press' | 'guide';
type PostStatus = 'draft' | 'published' | 'archived';

const typeLabels: Record<PostType, { label: string; color: string }> = {
  blog: { label: 'Blog', color: 'text-blue-600 bg-blue-50' },
  press: { label: 'Tin tức', color: 'text-purple-600 bg-purple-50' },
  guide: { label: 'Hướng dẫn', color: 'text-green-600 bg-green-50' },
};

const statusLabels: Record<PostStatus, { label: string; color: string }> = {
  draft: { label: 'Nháp', color: 'text-yellow-600 bg-yellow-50' },
  published: { label: 'Đã đăng', color: 'text-green-600 bg-green-50' },
  archived: { label: 'Lưu trữ', color: 'text-gray-600 bg-gray-100' },
};

export default function StaffPostsPage() {
  const router = useRouter();
  const { isAuthenticated, hasPermission } = useAuthStore();
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    featuredImage: '',
    type: 'blog' as PostType,
    status: 'draft' as PostStatus,
    categoryId: undefined as number | undefined,
    isFeatured: false,
  });

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = { page, limit: 20 };
      if (filterType) params.type = filterType;
      if (filterStatus) params.status = filterStatus;
      
      const response = await cmsApi.getPosts(params);
      const posts = response?.data || [];
      setPosts(posts);
      const total = response?.total || 0;
      const limit = response?.limit || 20;
      setTotalPages(Math.ceil(total / limit));
    } catch (error) {
      console.error('Failed to fetch posts:', error);
    } finally {
      setLoading(false);
    }
  }, [page, filterType, filterStatus]);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await cmsApi.getCategories();
      setCategories(Array.isArray(response) ? response : (response?.data || []));
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (!hasPermission('cms_posts', 'read')) {
      router.push('/dashboard');
      return;
    }
    fetchPosts();
    fetchCategories();
  }, [isAuthenticated, hasPermission, router, fetchPosts, fetchCategories]);

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const handleTitleChange = (title: string) => {
    setFormData((prev) => ({
      ...prev,
      title,
      slug: editingPost ? prev.slug : generateSlug(title),
    }));
  };

  const resetForm = () => {
    setFormData({
      title: '',
      slug: '',
      excerpt: '',
      content: '',
      featuredImage: '',
      type: 'blog',
      status: 'draft',
      categoryId: undefined,
      isFeatured: false,
    });
    setEditingPost(null);
    setError(null);
  };

  const handleEdit = (post: Post) => {
    setEditingPost(post);
    setFormData({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt || '',
      content: post.content || '',
      featuredImage: post.featuredImage || '',
      type: post.type,
      status: post.status,
      categoryId: post.categoryId,
      isFeatured: post.isFeatured,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      setError('Vui lòng nhập tiêu đề');
      return;
    }
    if (!formData.content.trim()) {
      setError('Vui lòng nhập nội dung');
      return;
    }

    try {
      setSaving(true);
      setError(null);

      if (editingPost) {
        await cmsApi.updatePost(editingPost.postId, formData);
      } else {
        await cmsApi.createPost(formData);
      }

      setShowModal(false);
      resetForm();
      fetchPosts();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể lưu bài viết');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!hasPermission('cms_posts', 'delete')) {
      alert('Bạn không có quyền xóa');
      return;
    }
    if (!confirm('Bạn có chắc muốn xóa bài viết này?')) return;

    try {
      await cmsApi.deletePost(id);
      fetchPosts();
    } catch (error) {
      alert('Không thể xóa bài viết');
    }
  };

  const filteredPosts = posts.filter((post) =>
    post.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAuthenticated) return null;

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <FileText className="w-6 h-6 text-green-600" />
              Quản lý Bài viết
            </h1>
            <p className="text-gray-500 mt-1">Tạo và quản lý bài viết blog, tin tức, hướng dẫn</p>
          </div>
          {hasPermission('cms_posts', 'create') && (
            <button
              onClick={() => {
                resetForm();
                setShowModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <Plus className="h-4 w-4" />
              Thêm bài viết
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Tìm kiếm bài viết..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-gray-400" />
              <select
                value={filterType}
                onChange={(e) => { setFilterType(e.target.value); setPage(1); }}
                className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                <option value="">Tất cả loại</option>
                <option value="blog">Blog</option>
                <option value="press">Tin tức</option>
                <option value="guide">Hướng dẫn</option>
              </select>
              <select
                value={filterStatus}
                onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
                className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="draft">Nháp</option>
                <option value="published">Đã đăng</option>
                <option value="archived">Lưu trữ</option>
              </select>
            </div>
          </div>
        </div>

        {/* Posts Table */}
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Bài viết</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Loại</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Trạng thái</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Lượt xem</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Ngày tạo</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center">
                    <div className="animate-spin h-8 w-8 border-4 border-green-500 border-t-transparent rounded-full mx-auto" />
                  </td>
                </tr>
              ) : filteredPosts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                    <FileText className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                    Chưa có bài viết nào
                  </td>
                </tr>
              ) : (
                filteredPosts.map((post) => (
                  <tr key={post.postId} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {post.featuredImage ? (
                          <img
                            src={post.featuredImage}
                            alt={post.title}
                            className="w-12 h-12 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center">
                            <FileText className="h-6 w-6 text-gray-400" />
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900 line-clamp-1">{post.title}</span>
                            {post.isFeatured && <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />}
                          </div>
                          <span className="text-sm text-gray-500">{post.slug}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 text-xs rounded-full font-medium ${typeLabels[post.type].color}`}>
                        {typeLabels[post.type].label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 text-xs rounded-full font-medium ${statusLabels[post.status].color}`}>
                        {statusLabels[post.status].label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 text-gray-500 text-sm">
                        <Eye className="h-4 w-4" />
                        {post.viewCount}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 text-gray-500 text-sm">
                        <Calendar className="h-4 w-4" />
                        {new Date(post.createdAt).toLocaleDateString('vi-VN')}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        {hasPermission('cms_posts', 'update') && (
                          <button
                            onClick={() => handleEdit(post)}
                            className="p-2 hover:bg-blue-50 rounded text-blue-600"
                            title="Chỉnh sửa"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                        )}
                        {hasPermission('cms_posts', 'delete') && (
                          <button
                            onClick={() => handleDelete(post.postId)}
                            className="p-2 hover:bg-red-50 rounded text-red-600"
                            title="Xóa"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t">
              <span className="text-sm text-gray-500">Trang {page} / {totalPages}</span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 1}
                  className="p-2 border rounded hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page === totalPages}
                  className="p-2 border rounded hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between z-10">
              <h2 className="text-xl font-bold text-gray-900">
                {editingPost ? 'Chỉnh sửa bài viết' : 'Tạo bài viết mới'}
              </h2>
              <button
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
                  <AlertCircle className="h-5 w-5 text-red-500" />
                  <p className="text-red-600">{error}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                {/* Title */}
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tiêu đề <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Nhập tiêu đề bài viết..."
                  />
                </div>

                {/* Slug */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Slug (URL)</label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData((prev) => ({ ...prev, slug: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>

                {/* Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Loại bài viết</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData((prev) => ({ ...prev, type: e.target.value as PostType }))}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="blog">Blog</option>
                    <option value="press">Tin tức</option>
                    <option value="guide">Hướng dẫn</option>
                  </select>
                </div>

                {/* Category */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Danh mục</label>
                  <select
                    value={formData.categoryId || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        categoryId: e.target.value ? Number(e.target.value) : undefined,
                      }))
                    }
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="">Chọn danh mục</option>
                    {categories
                      .filter((c) => c.type === formData.type || c.type === 'blog')
                      .map((cat) => (
                        <option key={cat.categoryId} value={cat.categoryId}>
                          {cat.name}
                        </option>
                      ))}
                  </select>
                </div>

                {/* Status */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value as PostStatus }))}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="draft">Nháp</option>
                    <option value="published">Xuất bản</option>
                    <option value="archived">Lưu trữ</option>
                  </select>
                </div>

                {/* Featured Image */}
                <div className="col-span-2">
                  <ImageUpload
                    value={formData.featuredImage}
                    onChange={(url) => setFormData((prev) => ({ ...prev, featuredImage: url }))}
                    type="blog"
                    aspectRatio="16/9"
                    label="Ảnh đại diện bài viết"
                    hint="Ảnh sẽ tự động được tối ưu và upload lên CDN (cdn.vunven.vn)"
                  />
                </div>

                {/* Excerpt */}
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tóm tắt</label>
                  <textarea
                    value={formData.excerpt}
                    onChange={(e) => setFormData((prev) => ({ ...prev, excerpt: e.target.value }))}
                    rows={2}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Mô tả ngắn gọn về bài viết..."
                  />
                </div>

                {/* Content - Rich Text Editor */}
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nội dung <span className="text-red-500">*</span>
                  </label>
                  <Suspense
                    fallback={
                      <div className="border border-gray-200 rounded-lg p-4 min-h-[300px] bg-gray-50 animate-pulse">
                        <div className="h-10 bg-gray-200 rounded mb-4"></div>
                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                      </div>
                    }
                  >
                    <RichTextEditor
                      content={formData.content}
                      onChange={(content) => setFormData((prev) => ({ ...prev, content }))}
                      placeholder="Bắt đầu viết nội dung bài viết..."
                    />
                  </Suspense>
                </div>

                {/* Featured checkbox */}
                <div className="col-span-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isFeatured}
                      onChange={(e) => setFormData((prev) => ({ ...prev, isFeatured: e.target.checked }))}
                      className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                    />
                    <span className="text-sm text-gray-700 flex items-center gap-1">
                      <Star className="h-4 w-4 text-yellow-500" />
                      Bài viết nổi bật
                    </span>
                  </label>
                </div>
              </div>

              {/* Note: Staff không có quyền chỉnh SEO */}
              <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-600">
                <p>💡 <strong>Lưu ý:</strong> Cài đặt SEO (Meta Title, Meta Description) được quản lý bởi Admin.</p>
              </div>

              {/* Submit */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Đang lưu...
                    </>
                  ) : (
                    editingPost ? 'Cập nhật' : 'Tạo bài viết'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StaffLayout>
  );
}
