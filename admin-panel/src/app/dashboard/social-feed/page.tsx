'use client';

import { useState, useEffect, useRef } from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import { getApiBaseUrl } from '@/lib/utils';
import { MessageSquare, Trash2, Eye, Search, Filter, RefreshCw, AlertTriangle, CheckCircle, XCircle, User, Plus, X, Send, Image, Upload, Loader2 } from 'lucide-react';
import { uploadToCatbox } from '@/lib/media';

// Helper to get token from zustand persisted storage
const getToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    const storage = localStorage.getItem('admin-auth-storage');
    if (storage) {
      const parsed = JSON.parse(storage);
      return parsed.state?.token || null;
    }
  } catch (e) {
    console.error('Failed to parse auth storage:', e);
  }
  return null;
};

interface SocialPost {
  postId: number;
  userId: number;
  content: string;
  imageUrl?: string | null;
  media?: Array<{ id: number; url: string; sortOrder: number; type: string }>;
  source?: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    userId: number;
    fullName: string;
    email: string;
    avatar: string | null;
  };
  _count?: {
    reactions: number;
  };
  isHidden?: boolean;
}

export default function SocialFeedAdminPage() {
  const apiUrl = getApiBaseUrl();
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'hidden' | 'reported'>('all');
  const [selectedPost, setSelectedPost] = useState<SocialPost | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [newPost, setNewPost] = useState({ content: '', imageUrl: '' });
  const [uploadingImage, setUploadingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchPosts();
  }, [filter]);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const token = getToken();
      const response = await fetch(`${apiUrl}/admin/social-feed?filter=${filter}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setPosts(data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAnnouncement = async () => {
    if (!newPost.content.trim()) return;
    
    try {
      setActionLoading(true);
      const token = getToken();
      const response = await fetch(`${apiUrl}/admin/social-feed/announcement`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newPost),
      });
      
      if (response.ok) {
        setShowCreateModal(false);
        setNewPost({ content: '', imageUrl: '' });
        fetchPosts();
      }
    } catch (error) {
      console.error('Failed to create announcement:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeletePost = async () => {
    if (!selectedPost) return;
    
    try {
      setActionLoading(true);
      const token = getToken();
      const response = await fetch(`${apiUrl}/admin/social-feed/${selectedPost.postId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        setPosts(posts.filter(p => p.postId !== selectedPost.postId));
        setShowDeleteModal(false);
        setSelectedPost(null);
      }
    } catch (error) {
      console.error('Failed to delete post:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleHidden = async (post: SocialPost) => {
    try {
      const token = getToken();
      const response = await fetch(`${apiUrl}/admin/social-feed/${post.postId}/toggle-visibility`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        setPosts(posts.map(p => 
          p.postId === post.postId ? { ...p, isHidden: !p.isHidden } : p
        ));
      }
    } catch (error) {
      console.error('Failed to toggle visibility:', error);
    }
  };

  const filteredPosts = posts.filter(post => 
    post.content.toLowerCase().includes(search.toLowerCase()) ||
    post.user?.fullName?.toLowerCase().includes(search.toLowerCase())
  );

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('vi-VN');
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <MessageSquare className="h-7 w-7 text-blue-600" />
              Quản lý Social Feed
            </h1>
            <p className="text-gray-500 mt-1">Quản lý bài viết và nội dung từ người dùng</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <Plus className="h-4 w-4" />
              Tạo thông báo
            </button>
            <button
              onClick={fetchPosts}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <MessageSquare className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Tổng bài viết</p>
                <p className="text-xl font-bold">{posts.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Hiển thị</p>
                <p className="text-xl font-bold">{posts.filter(p => !p.isHidden).length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Eye className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Đã ẩn</p>
                <p className="text-xl font-bold">{posts.filter(p => p.isHidden).length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Báo cáo</p>
                <p className="text-xl font-bold">0</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg border shadow-sm">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Tìm kiếm bài viết..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value as typeof filter)}
                className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Tất cả</option>
                <option value="hidden">Đã ẩn</option>
                <option value="reported">Bị báo cáo</option>
              </select>
            </div>
          </div>
        </div>

        {/* Posts List */}
        <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto text-gray-400" />
              <p className="mt-2 text-gray-500">Đang tải...</p>
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="p-8 text-center">
              <MessageSquare className="h-12 w-12 mx-auto text-gray-300" />
              <p className="mt-2 text-gray-500">Không có bài viết nào</p>
            </div>
          ) : (
            <div className="divide-y">
              {filteredPosts.map((post) => (
                <div key={post.postId} className={`p-4 hover:bg-gray-50 ${post.isHidden ? 'bg-gray-100' : ''}`}>
                  <div className="flex items-start gap-4">
                    {/* Avatar */}
                    <div className="flex-shrink-0">
                      {post.user?.avatar ? (
                        <img
                          src={post.user.avatar}
                          alt={post.user.fullName}
                          className="w-10 h-10 rounded-full"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <User className="h-5 w-5 text-blue-600" />
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-gray-900">{post.user?.fullName || 'Unknown'}</span>
                        <span className="text-xs text-gray-500">{post.user?.email}</span>
                        {post.isHidden && (
                          <span className="px-2 py-0.5 text-xs bg-yellow-100 text-yellow-700 rounded">Đã ẩn</span>
                        )}
                      </div>
                      <p className="text-gray-700 whitespace-pre-wrap">{post.content}</p>
                      {(post.media?.length || post.imageUrl) && (
                        <div className="mt-3 grid max-w-md grid-cols-4 gap-2">
                          {(post.media?.length ? post.media : [{ id: 0, url: post.imageUrl!, sortOrder: 0, type: 'image' }])
                            .slice(0, 4)
                            .map((media, index) => (
                              <div key={`${media.url}-${index}`} className="relative aspect-square overflow-hidden rounded-lg bg-gray-100">
                                <img src={media.url} alt="" className="h-full w-full object-cover" />
                                {index === 3 && (post.media?.length || 0) > 4 && (
                                  <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-bold text-white">
                                    +{(post.media?.length || 0) - 4}
                                  </span>
                                )}
                              </div>
                            ))}
                        </div>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                        <span>{formatDate(post.createdAt)}</span>
                        {post.source && <span>source: {post.source}</span>}
                        <span>❤️ {post._count?.reactions || 0} reactions</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleHidden(post)}
                        className={`p-2 rounded-lg transition-colors ${
                          post.isHidden 
                            ? 'bg-green-100 text-green-600 hover:bg-green-200' 
                            : 'bg-yellow-100 text-yellow-600 hover:bg-yellow-200'
                        }`}
                        title={post.isHidden ? 'Hiện bài viết' : 'Ẩn bài viết'}
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => {
                          setSelectedPost(post);
                          setShowDeleteModal(true);
                        }}
                        className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                        title="Xóa bài viết"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Delete Modal */}
      {showDeleteModal && selectedPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-red-100 rounded-full">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold">Xóa bài viết?</h3>
            </div>
            <p className="text-gray-600 mb-4">
              Bạn có chắc muốn xóa bài viết của <strong>{selectedPost.user?.fullName}</strong>? 
              Hành động này không thể hoàn tác.
            </p>
            <div className="p-3 bg-gray-100 rounded-lg mb-4 max-h-32 overflow-y-auto">
              <p className="text-sm text-gray-700">{selectedPost.content}</p>
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setSelectedPost(null);
                }}
                disabled={actionLoading}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                onClick={handleDeletePost}
                disabled={actionLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {actionLoading ? 'Đang xóa...' : 'Xóa'}
              </button>
            </div>
          </div>
        </div>
      )}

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
                  Hình ảnh (tùy chọn)
                </label>
                
                {/* Hidden file input */}
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (!file.type.startsWith('image/')) {
                      alert('Chỉ chấp nhận file ảnh!');
                      return;
                    }
                    setUploadingImage(true);
                    try {
                      const url = await uploadToCatbox(file);
                      setNewPost(prev => ({ ...prev, imageUrl: url }));
                    } catch (err) {
                      console.error('Upload failed:', err);
                      alert('Upload ảnh thất bại!');
                    } finally {
                      setUploadingImage(false);
                      if (imageInputRef.current) imageInputRef.current.value = '';
                    }
                  }}
                />

                {newPost.imageUrl ? (
                  <div className="relative inline-block">
                    <img
                      src={newPost.imageUrl}
                      alt="Preview"
                      className="max-h-40 rounded-lg border shadow-sm"
                    />
                    <button
                      onClick={() => setNewPost(prev => ({ ...prev, imageUrl: '' }))}
                      className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 shadow"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => imageInputRef.current?.click()}
                    disabled={uploadingImage}
                    className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-green-400 hover:bg-green-50 transition-colors w-full justify-center text-sm text-gray-500 disabled:opacity-50"
                  >
                    {uploadingImage ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin text-green-500" />
                        Đang upload...
                      </>
                    ) : (
                      <>
                        <Upload className="h-5 w-5" />
                        Bấm để chọn ảnh
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setNewPost({ content: '', imageUrl: '' });
                }}
                disabled={actionLoading}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                onClick={handleCreateAnnouncement}
                disabled={actionLoading || !newPost.content.trim()}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
              >
                <Send className="h-4 w-4" />
                {actionLoading ? 'Đang đăng...' : 'Đăng thông báo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
