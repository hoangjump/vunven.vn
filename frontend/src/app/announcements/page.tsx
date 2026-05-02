'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import {
  Megaphone,
  Sparkles,
  AlertTriangle,
  Wrench,
  Info,
  Tag,
  Pin,
  ChevronLeft,
  Loader2,
  Calendar,
  Heart,
  MessageCircle,
  Send,
  Trash2,
  CornerDownRight,
} from 'lucide-react';
import { useAuthStore } from '@/lib/store/auth.store';
import { sanitizeHtml } from '@/lib/utils/sanitizer';
import { getApiBaseUrl } from '@/lib/utils';

interface Announcement {
  id: number;
  title: string;
  content: string;
  type: 'info' | 'update' | 'promo' | 'warning' | 'maintenance';
  icon: string;
  isPinned: boolean;
  publishedAt: string;
  likeCount: number;
  commentCount: number;
  isLiked?: boolean;
}

interface CommentUser {
  id: number;
  fullName: string;
  avatar: string | null;
}

interface Comment {
  id: number;
  content: string;
  parentId: number | null;
  createdAt: string;
  user: CommentUser | null;
  replies: Comment[];
}

const API_URL = getApiBaseUrl();

const typeConfig: Record<string, { color: string; bg: string; border: string; icon: React.ReactNode; label: string }> = {
  info: {
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    icon: <Info className="h-4 w-4" />,
    label: 'Thông báo',
  },
  update: {
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    icon: <Sparkles className="h-4 w-4" />,
    label: 'Cập nhật',
  },
  promo: {
    color: 'text-orange-600',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    icon: <Tag className="h-4 w-4" />,
    label: 'Khuyến mãi',
  },
  warning: {
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    icon: <AlertTriangle className="h-4 w-4" />,
    label: 'Cảnh báo',
  },
  maintenance: {
    color: 'text-gray-600',
    bg: 'bg-gray-50',
    border: 'border-gray-200',
    icon: <Wrench className="h-4 w-4" />,
    label: 'Bảo trì',
  },
};

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function timeAgo(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);
  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin} phút trước`;
  if (diffHour < 24) return `${diffHour} giờ trước`;
  if (diffDay < 30) return `${diffDay} ngày trước`;
  return formatDate(dateStr);
}

function groupByMonth(items: Announcement[]) {
  const groups: Record<string, { date: Date; items: Announcement[] }> = {};
  items.forEach((item) => {
    const d = new Date(item.publishedAt);
    const label = d.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' });
    if (!groups[label]) groups[label] = { date: new Date(d.getFullYear(), d.getMonth(), 1), items: [] };
    groups[label].items.push(item);
  });

  // Sort months newest first
  const sorted = Object.entries(groups).sort(
    ([, a], [, b]) => b.date.getTime() - a.date.getTime()
  );

  // Within each month: pinned first, then by date desc
  const result: Record<string, Announcement[]> = {};
  for (const [label, group] of sorted) {
    group.items.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });
    result[label] = group.items;
  }
  return result;
}

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
}

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Comments state
  const [commentsMap, setCommentsMap] = useState<Record<number, Comment[]>>({});
  const [commentsOpen, setCommentsOpen] = useState<number | null>(null);
  const [commentText, setCommentText] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);
  const [replyTo, setReplyTo] = useState<{ commentId: number; userName: string } | null>(null);
  const commentInputRef = useRef<HTMLInputElement>(null);

  const { user, isAuthenticated } = useAuthStore();

  useEffect(() => {
    fetchAnnouncements(1);
    localStorage.setItem('announcement_last_seen', new Date().toISOString());
  }, []);

  const fetchAnnouncements = async (p: number) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/announcements?limit=20&page=${p}`, {
        headers: getAuthHeaders(),
      });
      if (!response.ok) return;
      const result = await response.json();
      setAnnouncements((prev) => (p === 1 ? result.data : [...prev, ...result.data]));
      setTotalPages(result.totalPages);
      setPage(p);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  // ==================== LIKE ====================
  const handleLike = async (id: number) => {
    if (!isAuthenticated) return;
    try {
      const res = await fetch(`${API_URL}/announcements/${id}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      });
      if (!res.ok) return;
      const result = await res.json();
      setAnnouncements((prev) =>
        prev.map((a) =>
          a.id === id ? { ...a, likeCount: result.likeCount, isLiked: result.liked } : a,
        ),
      );
    } catch {
      // silent
    }
  };

  // ==================== COMMENTS ====================
  const toggleComments = async (id: number) => {
    if (commentsOpen === id) {
      setCommentsOpen(null);
      setReplyTo(null);
      return;
    }
    setCommentsOpen(id);
    setReplyTo(null);
    setCommentText('');
    await fetchComments(id);
  };

  const fetchComments = async (announcementId: number) => {
    try {
      const res = await fetch(`${API_URL}/announcements/${announcementId}/comments?limit=50`);
      if (!res.ok) return;
      const result = await res.json();
      setCommentsMap((prev) => ({ ...prev, [announcementId]: result.data }));
    } catch {
      // silent
    }
  };

  const handleSubmitComment = async (announcementId: number) => {
    if (!commentText.trim() || !isAuthenticated || commentLoading) return;
    setCommentLoading(true);
    try {
      const body: Record<string, unknown> = { content: commentText.trim() };
      if (replyTo) body.parentId = replyTo.commentId;

      const res = await fetch(`${API_URL}/announcements/${announcementId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(body),
      });
      if (!res.ok) return;

      setCommentText('');
      setReplyTo(null);
      await fetchComments(announcementId);

      // Update comment count
      setAnnouncements((prev) =>
        prev.map((a) =>
          a.id === announcementId ? { ...a, commentCount: a.commentCount + 1 } : a,
        ),
      );
    } catch {
      // silent
    } finally {
      setCommentLoading(false);
    }
  };

  const handleDeleteComment = async (announcementId: number, commentId: number) => {
    if (!confirm('Xoá bình luận này?')) return;
    try {
      const res = await fetch(`${API_URL}/announcements/comments/${commentId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) return;
      await fetchComments(announcementId);
      setAnnouncements((prev) =>
        prev.map((a) =>
          a.id === announcementId ? { ...a, commentCount: Math.max(0, a.commentCount - 1) } : a,
        ),
      );
    } catch {
      // silent
    }
  };

  const grouped = groupByMonth(announcements);

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="container mx-auto px-4 py-6 max-w-2xl">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Link
            href="/dashboard"
            className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-500"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-orange-100 flex items-center justify-center">
              <Megaphone className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Thông báo</h1>
              <p className="text-xs text-gray-500">Cập nhật mới nhất từ Vun Vén</p>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && announcements.length === 0 && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
          </div>
        )}

        {/* Empty */}
        {!loading && announcements.length === 0 && (
          <div className="text-center py-20">
            <Megaphone className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">Chưa có thông báo nào</p>
          </div>
        )}

        {/* Timeline */}
        {Object.entries(grouped).map(([monthLabel, items]) => (
          <div key={monthLabel} className="mb-8">
            {/* Month label */}
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="h-4 w-4 text-gray-400" />
              <span className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
                {monthLabel}
              </span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            {/* Timeline items */}
            <div className="relative">
              <div className="absolute left-[19px] top-2 bottom-2 w-0.5 bg-gray-200" />

              <div className="space-y-4">
                {items.map((item, index) => {
                  const config = typeConfig[item.type] || typeConfig.info;
                  const isExpanded = expandedId === item.id;
                  const isCommentsOpen = commentsOpen === item.id;
                  const comments = commentsMap[item.id] || [];

                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="relative pl-12"
                    >
                      {/* Timeline dot */}
                      <div
                        className={`absolute left-2.5 top-3 w-4 h-4 rounded-full border-2 border-white shadow-sm ${config.bg} flex items-center justify-center`}
                      >
                        <div className={`w-2 h-2 rounded-full ${config.color.replace('text-', 'bg-')}`} />
                      </div>

                      {/* Card */}
                      <div
                        className={`w-full rounded-xl border ${config.border} ${config.bg}/30 bg-white hover:shadow-md transition-all duration-200 overflow-hidden`}
                      >
                        {/* Clickable header */}
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : item.id)}
                          className="w-full text-left p-4 group"
                        >
                          {/* Pinned badge */}
                          {item.isPinned && (
                            <div className="flex items-center gap-1 text-orange-500 text-xs font-medium mb-1.5">
                              <Pin className="h-3 w-3" />
                              Ghim
                            </div>
                          )}

                          {/* Title row */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${config.bg} ${config.color}`}>
                                  {config.icon}
                                  {config.label}
                                </span>
                              </div>
                              <h3 className="font-semibold text-gray-900 group-hover:text-orange-600 transition-colors">
                                {item.icon} {item.title}
                              </h3>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <div className="text-xs text-gray-400">{formatDate(item.publishedAt)}</div>
                              <div className="text-xs text-gray-300">{formatTime(item.publishedAt)}</div>
                            </div>
                          </div>

                          {/* Expandable content */}
                          <AnimatePresence>
                            {isExpanded && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="mt-3 pt-3 border-t border-gray-100"
                              >
                                <div
                                  className="text-sm text-gray-600 leading-relaxed prose prose-sm max-w-none"
                                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.content) }}
                                />
                              </motion.div>
                            )}
                          </AnimatePresence>

                          {/* Expand hint */}
                          {!isExpanded && (
                            <p className="text-xs text-gray-400 mt-2">Nhấn để xem chi tiết →</p>
                          )}
                        </button>

                        {/* Like & Comment bar */}
                        <div className="flex items-center border-t border-gray-100 px-4 py-2 gap-1">
                          <button
                            onClick={() => handleLike(item.id)}
                            disabled={!isAuthenticated}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all ${
                              item.isLiked
                                ? 'text-red-500 bg-red-50 hover:bg-red-100'
                                : 'text-gray-500 hover:bg-gray-100'
                            } ${!isAuthenticated ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            <Heart className={`h-4 w-4 ${item.isLiked ? 'fill-red-500' : ''}`} />
                            <span className="font-medium">{item.likeCount || 0}</span>
                          </button>

                          <button
                            onClick={() => toggleComments(item.id)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all ${
                              isCommentsOpen
                                ? 'text-blue-600 bg-blue-50 hover:bg-blue-100'
                                : 'text-gray-500 hover:bg-gray-100'
                            }`}
                          >
                            <MessageCircle className={`h-4 w-4 ${isCommentsOpen ? 'fill-blue-100' : ''}`} />
                            <span className="font-medium">{item.commentCount || 0}</span>
                          </button>
                        </div>

                        {/* Comments section */}
                        <AnimatePresence>
                          {isCommentsOpen && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="border-t border-gray-100 bg-gray-50/50"
                            >
                              {/* Comments list */}
                              <div className="px-4 py-3 space-y-3 max-h-80 overflow-y-auto">
                                {comments.length === 0 && (
                                  <p className="text-sm text-gray-400 text-center py-4">
                                    Chưa có bình luận nào. Hãy là người đầu tiên! 💬
                                  </p>
                                )}
                                {comments.map((c) => (
                                  <CommentItem
                                    key={c.id}
                                    comment={c}
                                    currentUserId={user?.userId}
                                    announcementId={item.id}
                                    onDelete={handleDeleteComment}
                                    onReply={(commentId, userName) => {
                                      setReplyTo({ commentId, userName });
                                      commentInputRef.current?.focus();
                                    }}
                                    isAuthenticated={isAuthenticated}
                                  />
                                ))}
                              </div>

                              {/* Comment input */}
                              {isAuthenticated ? (
                                <div className="px-4 py-3 border-t border-gray-100 bg-white">
                                  {replyTo && (
                                    <div className="flex items-center gap-1 text-xs text-blue-600 mb-1.5">
                                      <CornerDownRight className="h-3 w-3" />
                                      <span>Trả lời <strong>{replyTo.userName}</strong></span>
                                      <button
                                        onClick={() => setReplyTo(null)}
                                        className="ml-1 text-gray-400 hover:text-gray-600"
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  )}
                                  <div className="flex items-center gap-2">
                                    {/* Avatar */}
                                    <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                                      {user?.avatar ? (
                                        <img src={user.avatar} alt="" className="w-8 h-8 object-cover" />
                                      ) : (
                                        <span className="text-orange-600 text-xs font-bold">
                                          {user?.fullName?.charAt(0) || '?'}
                                        </span>
                                      )}
                                    </div>
                                    <input
                                      ref={commentInputRef}
                                      type="text"
                                      placeholder={replyTo ? `Trả lời ${replyTo.userName}...` : 'Viết bình luận...'}
                                      value={commentText}
                                      onChange={(e) => setCommentText(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                          e.preventDefault();
                                          handleSubmitComment(item.id);
                                        }
                                      }}
                                      className="flex-1 bg-gray-100 rounded-full px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-300 transition-all"
                                    />
                                    <button
                                      onClick={() => handleSubmitComment(item.id)}
                                      disabled={!commentText.trim() || commentLoading}
                                      className="p-2 text-orange-500 hover:bg-orange-50 rounded-full transition-colors disabled:opacity-30"
                                    >
                                      {commentLoading ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                      ) : (
                                        <Send className="h-4 w-4" />
                                      )}
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="px-4 py-3 border-t border-gray-100 text-center">
                                  <Link href="/login" className="text-sm text-orange-600 hover:underline font-medium">
                                    Đăng nhập để bình luận
                                  </Link>
                                </div>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}

        {/* Load more */}
        {page < totalPages && (
          <div className="text-center py-4">
            <button
              onClick={() => fetchAnnouncements(page + 1)}
              disabled={loading}
              className="px-6 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-all disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin mx-auto" />
              ) : (
                'Xem thêm thông báo'
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ==================== Comment Item Component ====================

function CommentItem({
  comment,
  currentUserId,
  announcementId,
  onDelete,
  onReply,
  isAuthenticated,
  isReply = false,
}: {
  comment: Comment;
  currentUserId?: number;
  announcementId: number;
  onDelete: (announcementId: number, commentId: number) => void;
  onReply: (commentId: number, userName: string) => void;
  isAuthenticated: boolean;
  isReply?: boolean;
}) {
  const isOwn = currentUserId && comment.user?.id === currentUserId;

  return (
    <div className={`${isReply ? 'ml-8 pl-3 border-l-2 border-gray-200' : ''}`}>
      <div className="flex items-start gap-2 group">
        {/* Avatar */}
        <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0 overflow-hidden mt-0.5">
          {comment.user?.avatar ? (
            <img src={comment.user.avatar} alt="" className="w-7 h-7 object-cover" />
          ) : (
            <span className="text-gray-500 text-[10px] font-bold">
              {comment.user?.fullName?.charAt(0) || '?'}
            </span>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="bg-white rounded-xl px-3 py-2 inline-block max-w-full">
            <span className="text-xs font-semibold text-gray-900">
              {comment.user?.fullName || 'Ẩn danh'}
            </span>
            <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">{comment.content}</p>
          </div>
          <div className="flex items-center gap-3 mt-0.5 px-1">
            <span className="text-[11px] text-gray-400">{timeAgo(comment.createdAt)}</span>
            {isAuthenticated && !isReply && (
              <button
                onClick={() => onReply(comment.id, comment.user?.fullName || 'Ẩn danh')}
                className="text-[11px] text-gray-400 hover:text-blue-500 font-medium transition-colors"
              >
                Trả lời
              </button>
            )}
            {isOwn && (
              <button
                onClick={() => onDelete(announcementId, comment.id)}
                className="text-[11px] text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Replies */}
      {comment.replies?.length > 0 && (
        <div className="mt-2 space-y-2">
          {comment.replies.map((r) => (
            <CommentItem
              key={r.id}
              comment={{ ...r, replies: [] }}
              currentUserId={currentUserId}
              announcementId={announcementId}
              onDelete={onDelete}
              onReply={onReply}
              isAuthenticated={isAuthenticated}
              isReply
            />
          ))}
        </div>
      )}
    </div>
  );
}
