'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import StaffLayout from '@/components/layout/StaffLayout';
import { socialApi } from '@/lib/api';
import { MessageCircle, Trash2, Eye, EyeOff, Flag, ChevronLeft, ChevronRight, Plus, X, Send, Image } from 'lucide-react';

interface Post {
  postId: number;
  id?: number;
  content: string;
  userId: number;
  user?: { fullName: string; email?: string };
  userFullName?: string;
  isVisible?: boolean;
  isHidden?: boolean;
  isPublished?: boolean;
  isReported?: boolean;
  likesCount: number;
  commentsCount: number;
  createdAt: string;
}

export default function SocialFeedPage() {
  const router = useRouter();
  const { isAuthenticated, hasPermission } = useAuthStore();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filter, setFilter] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPost, setNewPost] = useState({ content: '', imageUrl: '' });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (!hasPermission('social_feed', 'read')) {
      router.push('/dashboard');
      return;
    }
    fetchPosts();
  }, [isAuthenticated, page, filter]);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const params: any = { page, limit: 20 };
      if (filter === 'hidden') params.isVisible = false;
      if (filter === 'reported') params.isReported = true;
      
      const response = await socialApi.getPosts(params);
      if (response.success) {
        setPosts(response.data.posts || response.data || []);
        setTotalPages(response.data.totalPages || 1);
      }
    } catch (error) {
      console.error('Failed to fetch posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAnnouncement = async () => {
    if (!newPost.content.trim()) return;
    if (!hasPermission('social_feed', 'create')) {
      alert('Bạn không có quyền tạo thông báo');
      return;
    }
    try {
      setCreating(true);
      await socialApi.createAnnouncement(newPost);
      setShowCreateModal(false);
      setNewPost({ content: '', imageUrl: '' });
      fetchPosts();
    } catch (error) {
      alert('Không thể tạo thông báo');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleVisibility = async (id: number) => {
    if (!hasPermission('social_feed', 'update')) {
      alert('Bạn không có quyền cập nhật');
      return;
    }
    try {
      await socialApi.toggleVisibility(id);
      fetchPosts();
    } catch (error) {
      alert('Không thể cập nhật');
    }
  };

  const handleDelete = async (id: number) => {
    if (!hasPermission('social_feed', 'delete')) {
      alert('Bạn không có quyền xóa');
      return;
    }
    if (!confirm('Bạn có chắc muốn xóa bài đăng này?')) return;
    try {
      await socialApi.deletePost(id);
      fetchPosts();
    } catch (error) {
      alert('Không thể xóa bài đăng');
    }
  };

  if (!isAuthenticated) return null;

  return (
    <StaffLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quản lý Social Feed</h1>
            <p className="text-gray-500 mt-1">Quản lý bài đăng cộng đồng</p>
          </div>
          {hasPermission('social_feed', 'create') && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <Plus className="h-4 w-4" />
              Tạo thông báo
            </button>
          )}
        </div>

        {/* Filter */}
        <div className="bg-white rounded-xl shadow p-4">
          <div className="flex gap-2">
            {['all', 'hidden', 'reported'].map((f) => (
              <button
                key={f}
                onClick={() => { setFilter(f); setPage(1); }}
                className={`px-4 py-2 rounded-lg ${
                  filter === f 
                    ? 'bg-green-600 text-white' 
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {f === 'all' ? 'Tất cả' : f === 'hidden' ? 'Đã ẩn' : 'Bị báo cáo'}
              </button>
            ))}
          </div>
        </div>

        {/* Posts */}
        <div className="space-y-4">
          {loading ? (
            <div className="bg-white rounded-xl shadow p-8 text-center text-gray-500">
              Đang tải...
            </div>
          ) : posts.length === 0 ? (
            <div className="bg-white rounded-xl shadow p-8 text-center text-gray-500">
              <MessageCircle className="h-12 w-12 mx-auto text-gray-300 mb-2" />
              <p>Không có bài đăng nào</p>
            </div>
          ) : (
            posts.map((post) => {
              const isHidden = post.isHidden || post.isVisible === false;
              const displayName = post.userFullName || post.user?.fullName || 'Ẩn danh';
              return (
              <div key={post.postId} className={`bg-white rounded-xl shadow p-4 ${
                isHidden ? 'opacity-60' : ''
              }`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                      <span className="text-gray-600 font-medium">
                        {displayName.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium">{displayName}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(post.createdAt).toLocaleString('vi-VN')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {post.isReported && (
                      <span className="flex items-center gap-1 px-2 py-1 bg-red-100 text-red-600 text-xs rounded-full">
                        <Flag className="h-3 w-3" />
                        Báo cáo
                      </span>
                    )}
                    {isHidden && (
                      <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                        Đã ẩn
                      </span>
                    )}
                  </div>
                </div>
                
                <p className="mt-3 text-gray-700 whitespace-pre-wrap">{post.content}</p>
                
                <div className="mt-3 flex items-center justify-between pt-3 border-t">
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <span>{post.likesCount} lượt thích</span>
                    <span>{post.commentsCount} bình luận</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {hasPermission('social_feed', 'update') && (
                      <button
                        onClick={() => handleToggleVisibility(post.postId)}
                        className="p-2 hover:bg-gray-100 rounded"
                        title={isHidden ? 'Hiện bài' : 'Ẩn bài'}
                      >
                        {isHidden 
                          ? <Eye className="h-4 w-4 text-green-500" />
                          : <EyeOff className="h-4 w-4 text-gray-500" />
                        }
                      </button>
                    )}
                    {hasPermission('social_feed', 'delete') && (
                      <button
                        onClick={() => handleDelete(post.postId)}
                        className="p-2 hover:bg-gray-100 rounded"
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              );
            })
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => setPage(p => p - 1)}
              disabled={page === 1}
              className="p-2 border rounded hover:bg-gray-50 disabled:opacity-50"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <span className="text-sm text-gray-500">
              Trang {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage(p => p + 1)}
              disabled={page === totalPages}
              className="p-2 border rounded hover:bg-gray-50 disabled:opacity-50"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      {/* Create Announcement Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-lg p-6 max-w-lg w-full mx-4 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Send className="h-5 w-5 text-green-600" />
                Tạo thông báo mới
              </h3>
              <button 
                onClick={() => setShowCreateModal(false)}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nội dung thông báo</label>
                <textarea
                  value={newPost.content}
                  onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 min-h-[120px]"
                  placeholder="Nhập nội dung thông báo cho người dùng..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <Image className="h-4 w-4 inline mr-1" />
                  URL hình ảnh (tùy chọn)
                </label>
                <input
                  type="text"
                  value={newPost.imageUrl}
                  onChange={(e) => setNewPost({ ...newPost, imageUrl: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                  placeholder="https://example.com/image.jpg"
                />
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setNewPost({ content: '', imageUrl: '' });
                }}
                disabled={creating}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                onClick={handleCreateAnnouncement}
                disabled={creating || !newPost.content.trim()}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
              >
                <Send className="h-4 w-4" />
                {creating ? 'Đang đăng...' : 'Đăng thông báo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </StaffLayout>
  );
}
