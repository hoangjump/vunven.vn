'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { supportTicketService } from '@/lib/api';
import {
  ArrowLeft, Plus, MessageSquare, Clock, CheckCircle, AlertCircle,
  ChevronRight, Send, Loader2, X, Paperclip
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '@/lib/api';

interface Ticket {
  id: number;
  ticketNumber: string;
  subject: string;
  category: string;
  status: string;
  priority: string;
  createdAt: string;
  updatedAt: string;
}

interface TicketReply {
  id: number;
  message: string;
  isStaff: boolean;
  isInternalNote: boolean;
  userId: number;
  createdAt: string;
  attachments?: string[];
}

interface TicketDetail extends Ticket {
  replies: TicketReply[];
}

const CATEGORIES = [
  { value: 'cashback', label: 'Hạt gạo thưởng' },
  { value: 'withdrawal', label: 'Đổi thưởng' },
  { value: 'account', label: 'Tài khoản' },
  { value: 'order', label: 'Đơn hàng' },
  { value: 'other', label: 'Khác' },
];

const STATUS_MAP: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  open: { label: 'Mở', color: 'text-blue-600 bg-blue-50', icon: <AlertCircle className="w-3 h-3" /> },
  in_progress: { label: 'Đang xử lý', color: 'text-vv-orange bg-orange-50', icon: <Clock className="w-3 h-3" /> },
  waiting_reply: { label: 'Chờ phản hồi', color: 'text-yellow-600 bg-yellow-50', icon: <MessageSquare className="w-3 h-3" /> },
  resolved: { label: 'Đã giải quyết', color: 'text-green-600 bg-green-50', icon: <CheckCircle className="w-3 h-3" /> },
  closed: { label: 'Đã đóng', color: 'text-vv-textMuted bg-surface-soft', icon: <CheckCircle className="w-3 h-3" /> },
};

export default function SupportTicketsPage() {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<TicketDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [ticketsError, setTicketsError] = useState<string | null>(null);

  // Create form
  const [createForm, setCreateForm] = useState({ subject: '', category: 'cashback', message: '' });
  const [createAttachments, setCreateAttachments] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Reply
  const [replyText, setReplyText] = useState('');
  const [replyAttachments, setReplyAttachments] = useState<string[]>([]);
  const [replying, setReplying] = useState(false);

  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true);
      setTicketsError(null);
      const res = await supportTicketService.getMyTickets();
      const payload = res?.data || res;
      const nextTickets = Array.isArray(payload?.tickets)
        ? payload.tickets
        : Array.isArray(payload?.items)
          ? payload.items
          : Array.isArray(payload)
            ? payload
            : [];
      setTickets(nextTickets);
    } catch (error) {
      const message = getErrorMessage(error, 'Không thể tải danh sách yêu cầu hỗ trợ');
      setTickets([]);
      setTicketsError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) { router.push('/login'); return; }
    fetchTickets();
  }, [isAuthenticated, fetchTickets, router]);

  const uploadImage = async (file: File): Promise<string | null> => {
    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/media/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data?.data?.url || null;
    } catch {
      toast.error('Không thể tải hình lên');
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, target: 'create' | 'reply') => {
    const files = e.target.files;
    if (!files) return;
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) { toast.error('Chỉ hỗ trợ hình ảnh'); continue; }
      if (file.size > 5 * 1024 * 1024) { toast.error('Hình ảnh tối đa 5MB'); continue; }
      const url = await uploadImage(file);
      if (url) {
        if (target === 'create') setCreateAttachments(prev => [...prev, url]);
        else setReplyAttachments(prev => [...prev, url]);
      }
    }
    e.target.value = '';
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.subject.trim() || !createForm.message.trim()) {
      toast.error('Vui lòng điền đầy đủ thông tin');
      return;
    }
    if (createForm.subject.trim().length < 2) {
      toast.error('Tiêu đề phải có ít nhất 2 ký tự');
      return;
    }
    if (createForm.message.trim().length < 5) {
      toast.error('Nội dung phải có ít nhất 5 ký tự');
      return;
    }
    try {
      setCreating(true);
      await supportTicketService.create({ ...createForm, attachments: createAttachments });
      toast.success('Đã tạo yêu cầu hỗ trợ');
      setShowCreate(false);
      setCreateForm({ subject: '', category: 'cashback', message: '' });
      setCreateAttachments([]);
      fetchTickets();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể tạo yêu cầu'));
    } finally {
      setCreating(false);
    }
  };

  const openTicket = async (id: number) => {
    try {
      setLoadingDetail(true);
      const res = await supportTicketService.getMyTicketDetail(id);
      setSelectedTicket(res.data);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể tải chi tiết'));
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleReply = async () => {
    if (!selectedTicket || !replyText.trim()) return;
    try {
      setReplying(true);
      await supportTicketService.reply(selectedTicket.id, { message: replyText, attachments: replyAttachments });
      toast.success('Đã gửi phản hồi');
      setReplyText('');
      setReplyAttachments([]);
      openTicket(selectedTicket.id);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể gửi'));
    } finally {
      setReplying(false);
    }
  };

  const handleClose = async () => {
    if (!selectedTicket) return;
    if (!confirm('Đóng yêu cầu hỗ trợ này?')) return;
    try {
      await supportTicketService.close(selectedTicket.id);
      toast.success('Đã đóng yêu cầu');
      setSelectedTicket(null);
      fetchTickets();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể đóng'));
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const statusInfo = (status: string) => STATUS_MAP[status] || STATUS_MAP.open;

  return (
    <div className="min-h-screen bg-canvas">
      <div className="container mx-auto max-w-5xl px-4 py-6">
        <div className="rounded-md border border-hairline bg-canvas p-5 shadow-card md:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3">
              <Link href="/support" className="mt-1 rounded-full bg-surface-soft p-2 text-vv-orange hover:bg-surface-strong">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div>
                <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-surface-soft px-3 py-1 text-xs font-bold text-ink">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Góc hỗ trợ Vun Vén
                </p>
                <h1 className="text-3xl font-black tracking-tight text-ink md:text-4xl">Yêu cầu hỗ trợ</h1>
                <p className="mt-2 max-w-2xl text-sm text-vv-textMuted">Gửi vấn đề về hạt gạo, đổi thưởng hoặc tài khoản; đội hỗ trợ sẽ phản hồi trong cùng một luồng.</p>
              </div>
            </div>
            <button
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-vv-orange px-5 py-3 font-bold text-white transition-colors hover:bg-vv-orangeHover"
            >
              <Plus className="w-4 h-4" />
              Tạo yêu cầu
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 pb-8 max-w-3xl">
        {ticketsError && (
          <div className="mb-4 rounded-md border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <p className="font-semibold">Không tải được danh sách yêu cầu.</p>
            <p className="mt-1">{ticketsError}</p>
            <button onClick={fetchTickets} className="mt-2 rounded-full bg-canvas px-3 py-1.5 text-xs font-bold text-red-600 shadow-card">Thử tải lại</button>
          </div>
        )}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-vv-orange"></div>
          </div>
        ) : tickets.length === 0 ? (
          <div className="rounded-md border border-hairline bg-canvas px-6 py-16 text-center text-vv-textMuted shadow-card">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-soft">
              <MessageSquare className="h-8 w-8 text-vv-orange" />
            </div>
            <p className="text-lg font-bold text-ink">Bạn chưa có yêu cầu hỗ trợ nào</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-vv-textMuted">Khi gặp lỗi hoàn hạt gạo, đổi thưởng hoặc tài khoản, tạo yêu cầu để Vun Vén theo dõi giúp bạn.</p>
            <button
              onClick={() => setShowCreate(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-md bg-vv-orange px-5 py-3 font-bold text-white transition-colors hover:bg-vv-orangeHover"
            >
              <Plus className="w-4 h-4" />
              Tạo yêu cầu đầu tiên
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {tickets.map((ticket) => {
              const si = statusInfo(ticket.status);
              return (
                <button
                  key={ticket.id}
                  onClick={() => openTicket(ticket.id)}
                  className="w-full rounded-md border border-hairline bg-canvas p-4 flex items-center gap-4 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-vv-orange hover:shadow-card"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs text-vv-textMuted">#{ticket.id}</span>
                      <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${si.color}`}>
                        {si.icon} {si.label}
                      </span>
                      <span className="text-xs text-vv-textMuted bg-surface-soft px-2 py-0.5 rounded-full">
                        {CATEGORIES.find(c => c.value === ticket.category)?.label || ticket.category}
                      </span>
                    </div>
                    <p className="font-medium text-ink truncate">{ticket.subject}</p>
                    <p className="text-xs text-vv-textMuted mt-1">{formatDate(ticket.createdAt)}</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-vv-textMuted flex-shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-scrim z-50 flex items-center justify-center p-4">
          <div className="bg-canvas rounded-md w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-card">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-ink">Tạo yêu cầu hỗ trợ</h2>
                <button onClick={() => setShowCreate(false)} className="text-vv-textMuted hover:text-ink">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-ink mb-1">Danh mục</label>
                  <select
                    value={createForm.category}
                    onChange={e => setCreateForm(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full px-3 py-2 border border-hairline rounded-sm focus:ring-2 focus:ring-vv-orange focus:border-vv-orange"
                  >
                    {CATEGORIES.map(c => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-ink mb-1">Tiêu đề</label>
                  <input
                    type="text"
                    value={createForm.subject}
                    onChange={e => setCreateForm(prev => ({ ...prev, subject: e.target.value }))}
                    placeholder="Mô tả ngắn vấn đề"
                    className="w-full px-3 py-2 border border-hairline rounded-sm focus:ring-2 focus:ring-vv-orange focus:border-vv-orange"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-ink mb-1">Nội dung chi tiết</label>
                  <textarea
                    value={createForm.message}
                    onChange={e => setCreateForm(prev => ({ ...prev, message: e.target.value }))}
                    placeholder="Mô tả chi tiết vấn đề bạn gặp phải..."
                    rows={5}
                    className="w-full px-3 py-2 border border-hairline rounded-sm focus:ring-2 focus:ring-vv-orange focus:border-vv-orange resize-none"
                    required
                  />
                </div>
                {/* Attachments */}
                <div>
                  <label className="block text-sm font-medium text-ink mb-1">Hình ảnh đính kèm</label>
                  <div className="flex flex-wrap gap-2">
                    {createAttachments.map((url, i) => (
                      <div key={i} className="relative group">
                        <img src={url} alt="" className="w-16 h-16 object-cover rounded-sm border border-hairline" />
                        <button
                          type="button"
                          onClick={() => setCreateAttachments(prev => prev.filter((_, idx) => idx !== i))}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                        >×</button>
                      </div>
                    ))}
                    <label className="w-16 h-16 border-2 border-dashed border-hairline rounded-sm flex items-center justify-center cursor-pointer hover:border-vv-orange transition">
                      {uploading ? <Loader2 className="w-5 h-5 animate-spin text-vv-textMuted" /> : <Paperclip className="w-5 h-5 text-vv-textMuted" />}
                      <input type="file" accept="image/*" multiple className="hidden" onChange={e => handleFileSelect(e, 'create')} />
                    </label>
                  </div>
                  <p className="text-xs text-vv-textMuted mt-1">Tối đa 5MB/hình</p>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                    className="px-4 py-2 text-ink bg-surface-soft rounded-sm hover:bg-surface-strong transition-colors"
                  >
                    Huỷ
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-vv-orange text-white rounded-sm hover:bg-vv-orangeHover disabled:opacity-50 transition-colors"
                  >
                    {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    Gửi yêu cầu
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {(selectedTicket || loadingDetail) && (
        <div className="fixed inset-0 bg-scrim z-50 flex items-center justify-center p-4">
          <div className="bg-canvas rounded-md w-full max-w-2xl max-h-[90vh] flex flex-col shadow-card">
            {loadingDetail ? (
              <div className="flex justify-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-vv-orange"></div>
              </div>
            ) : selectedTicket && (
              <>
                {/* Header */}
                <div className="p-6 border-b border-hairline flex-shrink-0">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm text-vv-textMuted">#{selectedTicket.id}</span>
                        {(() => {
                          const si = statusInfo(selectedTicket.status);
                          return (
                            <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${si.color}`}>
                              {si.icon} {si.label}
                            </span>
                          );
                        })()}
                      </div>
                      <h2 className="text-xl font-bold text-ink">{selectedTicket.subject}</h2>
                      <p className="text-sm text-vv-textMuted mt-1">{formatDate(selectedTicket.createdAt)}</p>
                    </div>
                    <button onClick={() => setSelectedTicket(null)} className="text-vv-textMuted hover:text-ink">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Replies */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {selectedTicket.replies?.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-md p-4 ${
                        !msg.isStaff
                          ? 'bg-blue-50 ml-8'
                          : 'bg-green-50 mr-8'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs font-medium text-ink">
                          {msg.isStaff ? 'Hỗ trợ viên' : 'Bạn'}
                        </span>
                        <span className="text-xs text-vv-textMuted">{formatDate(msg.createdAt)}</span>
                      </div>
                      <p className="text-sm text-ink whitespace-pre-wrap">{msg.message}</p>
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="flex gap-2 mt-2 flex-wrap">
                          {msg.attachments.map((url: string, i: number) => (
                            <a key={i} href={url} target="_blank" rel="noopener noreferrer">
                              <img src={url} alt="" className="w-20 h-20 object-cover rounded-sm border border-hairline hover:opacity-80 transition" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Reply / Actions */}
                {selectedTicket.status !== 'closed' && selectedTicket.status !== 'resolved' && (
                  <div className="p-4 border-t border-hairline flex-shrink-0">
                    {/* Reply attachments preview */}
                    {replyAttachments.length > 0 && (
                      <div className="flex gap-2 mb-2 flex-wrap">
                        {replyAttachments.map((url, i) => (
                          <div key={i} className="relative group">
                            <img src={url} alt="" className="w-12 h-12 object-cover rounded-sm border border-hairline" />
                            <button
                              onClick={() => setReplyAttachments(prev => prev.filter((_, idx) => idx !== i))}
                              className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                            >×</button>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <label className="px-2 py-2 border border-hairline rounded-sm cursor-pointer hover:bg-surface-soft transition flex items-center">
                        {uploading ? <Loader2 className="w-4 h-4 animate-spin text-vv-textMuted" /> : <Paperclip className="w-4 h-4 text-vv-textMuted" />}
                        <input type="file" accept="image/*" multiple className="hidden" onChange={e => handleFileSelect(e, 'reply')} />
                      </label>
                      <input
                        type="text"
                        value={replyText}
                        onChange={e => setReplyText(e.target.value)}
                        placeholder="Nhập phản hồi..."
                        className="flex-1 px-3 py-2 border border-hairline rounded-sm focus:ring-2 focus:ring-vv-orange focus:border-vv-orange"
                        onKeyDown={e => e.key === 'Enter' && handleReply()}
                      />
                      <button
                        onClick={handleReply}
                        disabled={replying || (!replyText.trim() && replyAttachments.length === 0)}
                        className="px-4 py-2 bg-vv-orange text-white rounded-sm hover:bg-vv-orangeHover disabled:opacity-50 transition-colors"
                      >
                        {replying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      </button>
                    </div>
                    <div className="flex justify-end mt-2">
                      <button
                        onClick={handleClose}
                        className="text-sm text-vv-textMuted hover:text-red-500 transition-colors"
                      >
                        Đóng yêu cầu
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
