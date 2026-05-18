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
import { FadeInView } from '@/components/ui/fade-in-view';
import { Button } from '@/components/ui/button';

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

const typeConfig: Record<
  string,
  { color: string; bg: string; border: string; icon: React.ReactNode; label: string }
> = {
  info: {
    color: 'text-ink',
    bg: 'bg-surface-soft',
    border: 'border-hairline',
    icon: <Info className="h-4 w-4" />,
    label: 'Thông báo',
  },
  update: {
    color: 'text-vv-sprout',
    bg: 'bg-surface-soft',
    border: 'border-hairline',
    icon: <Sparkles className="h-4 w-4" />,
    label: 'Cập nhật',
  },
  promo: {
    color: 'text-vv-orange',
    bg: 'bg-surface-soft',
    border: 'border-hairline',
    icon: <Tag className="h-4 w-4" />,
    label: 'Khuyến mãi',
  },
  warning: {
    color: 'text-vv-warning',
    bg: 'bg-surface-soft',
    border: 'border-hairline',
    icon: <AlertTriangle className="h-4 w-4" />,
    label: 'Cảnh báo',
  },
  maintenance: {
    color: 'text-vv-textMuted',
    bg: 'bg-surface-soft',
    border: 'border-hairline',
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
    if (!groups[label])
      groups[label] = { date: new Date(d.getFullYear(), d.getMonth(), 1), items: [] };
    groups[label].items.push(item);
  });

  const sorted = Object.entries(groups).sort(
    ([, a], [, b]) => b.date.getTime() - a.date.getTime(),
  );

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
    <div className="min-h-screen bg-canvas text-ink">
      {/* Hero */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mx-auto max-w-2xl text-center">
              <p className="mb-3 text-uppercase-tag uppercase tracking-[0.32px] text-vv-textMuted">
                Cập nhật
              </p>
              <h1 className="text-display-xl text-ink">Thông báo từ Vun Vén</h1>
              <p className="mx-auto mt-4 max-w-lg text-body-md text-vv-textMuted">
                Cập nhật mới nhất về chương trình hạt gạo thưởng, khuyến mãi và tính năng mới.
              </p>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Timeline Content */}
      <section>
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <div className="mx-auto max-w-2xl">
            {/* Loading */}
            {loading && announcements.length === 0 && (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-6 w-6 animate-spin text-vv-orange" />
              </div>
            )}

            {/* Empty */}
            {!loading && announcements.length === 0 && (
              <div className="py-20 text-center">
                <Megaphone className="mx-auto mb-3 h-12 w-12 text-vv-textMuted" />
                <p className="text-body-md text-vv-textMuted">Chưa có thông báo nào</p>
              </div>
            )}

            {/* Timeline */}
            {Object.entries(grouped).map(([monthLabel, items]) => (
              <div key={monthLabel} className="mb-8">
                {/* Month label */}
                <div className="mb-4 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-vv-textMuted" />
                  <span className="text-caption uppercase tracking-wide text-vv-textMuted">
                    {monthLabel}
                  </span>
                  <div className="h-px flex-1 bg-hairline" />
                </div>

                {/* Timeline items */}
                <div className="relative">
                  <div className="absolute bottom-2 left-[19px] top-2 w-0.5 bg-hairline" />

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
                            className={`absolute left-2.5 top-3 flex h-4 w-4 items-center justify-center rounded-full border-2 border-canvas shadow-flat ${config.bg}`}
                          >
                            <div className="h-2 w-2 rounded-full bg-vv-orange" />
                          </div>

                          {/* Card */}
                          <div
                            className={`w-full overflow-hidden rounded-md border ${config.border} bg-canvas transition-all duration-200 hover:shadow-card`}
                          >
                            {/* Clickable header */}
                            <button
                              onClick={() => setExpandedId(isExpanded ? null : item.id)}
                              className="group w-full p-4 text-left"
                            >
                              {/* Pinned badge */}
                              {item.isPinned && (
                                <div className="mb-1.5 flex items-center gap-1 text-body-sm font-medium text-vv-orange">
                                  <Pin className="h-3 w-3" />
                                  Ghim
                                </div>
                              )}

                              {/* Title row */}
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="mb-1 flex items-center gap-2">
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-body-sm font-medium ${config.bg} ${config.color}`}
                                    >
                                      {config.icon}
                                      {config.label}
                                    </span>
                                  </div>
                                  <h3 className="text-title-md text-ink transition-colors group-hover:text-vv-orange">
                                    {item.icon} {item.title}
                                  </h3>
                                </div>
                                <div className="flex-shrink-0 text-right">
                                  <div className="text-body-sm text-vv-textMuted">
                                    {formatDate(item.publishedAt)}
                                  </div>
                                  <div className="text-body-sm text-vv-textMuted/60">
                                    {formatTime(item.publishedAt)}
                                  </div>
                                </div>
                              </div>

                              {/* Expandable content */}
                              <AnimatePresence>
                                {isExpanded && (
                                  <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="mt-3 border-t border-hairline-soft pt-3"
                                  >
                                    <div
                                      className="prose prose-sm max-w-none text-body-sm leading-relaxed text-vv-textMuted"
                                      dangerouslySetInnerHTML={{
                                        __html: sanitizeHtml(item.content),
                                      }}
                                    />
                                  </motion.div>
                                )}
                              </AnimatePresence>

                              {/* Expand hint */}
                              {!isExpanded && (
                                <p className="mt-2 text-body-sm text-vv-textMuted">
                                  Nhấn để xem chi tiết →
                                </p>
                              )}
                            </button>

                            {/* Like & Comment bar */}
                            <div className="flex items-center gap-1 border-t border-hairline-soft px-4 py-2">
                              <button
                                onClick={() => handleLike(item.id)}
                                disabled={!isAuthenticated}
                                className={`flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-body-sm transition-all ${
                                  item.isLiked
                                    ? 'bg-surface-soft text-vv-error hover:bg-surface-strong'
                                    : 'text-vv-textMuted hover:bg-surface-soft'
                                } ${!isAuthenticated ? 'cursor-not-allowed opacity-50' : ''}`}
                              >
                                <Heart
                                  className={`h-4 w-4 ${item.isLiked ? 'fill-current' : ''}`}
                                />
                                <span className="font-medium">{item.likeCount || 0}</span>
                              </button>

                              <button
                                onClick={() => toggleComments(item.id)}
                                className={`flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-body-sm transition-all ${
                                  isCommentsOpen
                                    ? 'bg-surface-soft text-ink hover:bg-surface-strong'
                                    : 'text-vv-textMuted hover:bg-surface-soft'
                                }`}
                              >
                                <MessageCircle
                                  className={`h-4 w-4 ${isCommentsOpen ? 'fill-surface-strong' : ''}`}
                                />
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
                                  className="border-t border-hairline-soft bg-surface-soft"
                                >
                                  {/* Comments list */}
                                  <div className="max-h-80 space-y-3 overflow-y-auto px-4 py-3">
                                    {comments.length === 0 && (
                                      <p className="py-4 text-center text-body-sm text-vv-textMuted">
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
                                    <div className="border-t border-hairline-soft bg-canvas px-4 py-3">
                                      {replyTo && (
                                        <div className="mb-1.5 flex items-center gap-1 text-body-sm text-ink">
                                          <CornerDownRight className="h-3 w-3" />
                                          <span>
                                            Trả lời <strong>{replyTo.userName}</strong>
                                          </span>
                                          <button
                                            onClick={() => setReplyTo(null)}
                                            className="ml-1 text-vv-textMuted hover:text-ink"
                                          >
                                            ✕
                                          </button>
                                        </div>
                                      )}
                                      <div className="flex items-center gap-2">
                                        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-soft">
                                          {user?.avatar ? (
                                            <img
                                              src={user.avatar}
                                              alt=""
                                              className="h-8 w-8 object-cover"
                                            />
                                          ) : (
                                            <span className="text-body-sm font-bold text-vv-orange">
                                              {user?.fullName?.charAt(0) || '?'}
                                            </span>
                                          )}
                                        </div>
                                        <input
                                          ref={commentInputRef}
                                          type="text"
                                          placeholder={
                                            replyTo
                                              ? `Trả lời ${replyTo.userName}...`
                                              : 'Viết bình luận...'
                                          }
                                          value={commentText}
                                          onChange={(e) => setCommentText(e.target.value)}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !e.shiftKey) {
                                              e.preventDefault();
                                              handleSubmitComment(item.id);
                                            }
                                          }}
                                          className="flex-1 rounded-full bg-surface-soft px-4 py-2 text-body-sm outline-none transition-all focus:ring-2 focus:ring-ink"
                                        />
                                        <button
                                          onClick={() => handleSubmitComment(item.id)}
                                          disabled={!commentText.trim() || commentLoading}
                                          className="rounded-full p-2 text-vv-orange transition-colors hover:bg-surface-soft disabled:opacity-30"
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
                                    <div className="border-t border-hairline-soft px-4 py-3 text-center">
                                      <Link
                                        href="/login"
                                        className="text-body-sm font-medium text-vv-orange hover:underline"
                                      >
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
              <div className="py-4 text-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fetchAnnouncements(page + 1)}
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="mx-auto h-4 w-4 animate-spin" />
                  ) : (
                    'Xem thêm thông báo'
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      </section>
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
    <div className={`${isReply ? 'ml-8 border-l-2 border-hairline pl-3' : ''}`}>
      <div className="group flex items-start gap-2">
        {/* Avatar */}
        <div className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-strong">
          {comment.user?.avatar ? (
            <img src={comment.user.avatar} alt="" className="h-7 w-7 object-cover" />
          ) : (
            <span className="text-[10px] font-bold text-vv-textMuted">
              {comment.user?.fullName?.charAt(0) || '?'}
            </span>
          )}
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="inline-block max-w-full rounded-sm border border-hairline-soft bg-canvas px-3 py-2">
            <span className="text-body-sm font-semibold text-ink">
              {comment.user?.fullName || 'Ẩn danh'}
            </span>
            <p className="whitespace-pre-wrap break-words text-body-sm text-vv-textMuted">
              {comment.content}
            </p>
          </div>
          <div className="mt-0.5 flex items-center gap-3 px-1">
            <span className="text-body-sm text-vv-textMuted">{timeAgo(comment.createdAt)}</span>
            {isAuthenticated && !isReply && (
              <button
                onClick={() => onReply(comment.id, comment.user?.fullName || 'Ẩn danh')}
                className="text-body-sm font-medium text-vv-textMuted transition-colors hover:text-ink"
              >
                Trả lời
              </button>
            )}
            {isOwn && (
              <button
                onClick={() => onDelete(announcementId, comment.id)}
                className="text-body-sm text-vv-textMuted opacity-0 transition-all hover:text-vv-error group-hover:opacity-100"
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
