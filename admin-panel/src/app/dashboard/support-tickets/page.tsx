'use client';

import { useState, useEffect, useCallback } from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import { supportTicketAdminService } from '@/lib/api';
import { MessageSquare, Send, X, Clock, CheckCircle, AlertCircle, ChevronRight } from 'lucide-react';

interface Ticket {
  id: number;
  userId: number;
  ticketNumber: string;
  subject: string;
  category: string;
  status: string;
  priority: string;
  assignedTo: number | null;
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

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  open: { label: 'Mở', color: 'bg-blue-100 text-blue-700' },
  in_progress: { label: 'Đang xử lý', color: 'bg-orange-100 text-orange-700' },
  waiting_reply: { label: 'Chờ phản hồi', color: 'bg-yellow-100 text-yellow-700' },
  resolved: { label: 'Đã giải quyết', color: 'bg-green-100 text-green-700' },
  closed: { label: 'Đã đóng', color: 'bg-gray-100 text-gray-700' },
};

const CATEGORIES: Record<string, string> = {
  cashback: 'Hạt gạo thưởng', withdrawal: 'Đổi thưởng', account: 'Tài khoản', order: 'Đơn hàng', general: 'Chung', other: 'Khác',
};

export default function SupportTicketsAdminPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('open');
  const [selectedTicket, setSelectedTicket] = useState<TicketDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true);
      const res = await supportTicketAdminService.getAll({ status: filter });
      const list = Array.isArray(res.data) ? res.data : res.data?.data || res.data?.items || [];
      setTickets(list);
    } catch {
      showToast('Không thể tải danh sách', 'error');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  const openTicket = async (id: number) => {
    try {
      setLoadingDetail(true);
      const res = await supportTicketAdminService.getById(id);
      setSelectedTicket(res.data);
    } catch {
      showToast('Không thể tải chi tiết', 'error');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleReply = async () => {
    if (!selectedTicket || !replyText.trim()) return;
    try {
      setReplying(true);
      await supportTicketAdminService.reply(selectedTicket.id, { message: replyText });
      showToast('Đã gửi phản hồi');
      setReplyText('');
      openTicket(selectedTicket.id);
    } catch {
      showToast('Không thể gửi', 'error');
    } finally {
      setReplying(false);
    }
  };

  const handleStatusChange = async (id: number, status: string) => {
    try {
      await supportTicketAdminService.updateStatus(id, status);
      showToast('Đã cập nhật trạng thái');
      if (selectedTicket?.id === id) openTicket(id);
      fetchTickets();
    } catch {
      showToast('Không thể cập nhật', 'error');
    }
  };

  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MessageSquare className="w-6 h-6 text-orange-500" />
            <h1 className="text-2xl font-bold text-gray-900">Yêu cầu hỗ trợ</h1>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 flex-wrap">
          {Object.entries(STATUS_MAP).map(([key, { label }]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                filter === key ? 'bg-orange-500 text-white' : 'bg-white border text-gray-600 hover:bg-gray-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Ticket List */}
          <div className="space-y-3">
            {loading ? (
              <div className="flex justify-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
              </div>
            ) : tickets.length === 0 ? (
              <div className="bg-white rounded-xl border p-12 text-center text-gray-500">
                <MessageSquare className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>Không có ticket nào</p>
              </div>
            ) : (
              tickets.map(ticket => {
                const si = STATUS_MAP[ticket.status] || STATUS_MAP.open;
                return (
                  <button
                    key={ticket.id}
                    onClick={() => openTicket(ticket.id)}
                    className={`w-full bg-white rounded-xl border p-4 text-left hover:bg-gray-50 transition-colors ${
                      selectedTicket?.id === ticket.id ? 'border-orange-300 bg-orange-50/30' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs text-gray-400">#{ticket.ticketNumber || ticket.id}</span>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${si.color}`}>{si.label}</span>
                      <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{CATEGORIES[ticket.category] || ticket.category}</span>
                    </div>
                    <p className="font-medium text-gray-900 truncate">{ticket.subject}</p>
                    <div className="flex items-center justify-between mt-2">
                      <p className="text-xs text-gray-500">User #{ticket.userId} • {formatDate(ticket.createdAt)}</p>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Ticket Detail */}
          <div>
            {loadingDetail ? (
              <div className="bg-white rounded-xl border p-12 flex justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
              </div>
            ) : selectedTicket ? (
              <div className="bg-white rounded-xl border sticky top-4">
                {/* Header */}
                <div className="p-4 border-b">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm text-gray-400">#{selectedTicket.ticketNumber || selectedTicket.id}</span>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${(STATUS_MAP[selectedTicket.status] || STATUS_MAP.open).color}`}>
                          {(STATUS_MAP[selectedTicket.status] || STATUS_MAP.open).label}
                        </span>
                      </div>
                      <h3 className="font-bold text-gray-900">{selectedTicket.subject}</h3>
                      <p className="text-xs text-gray-500 mt-1">User #{selectedTicket.userId} • {formatDate(selectedTicket.createdAt)}</p>
                    </div>
                    <div>
                      <select
                        value={selectedTicket.status}
                        onChange={e => handleStatusChange(selectedTicket.id, e.target.value)}
                        className="text-xs px-2 py-1 border rounded-lg"
                      >
                        {Object.entries(STATUS_MAP).map(([key, { label }]) => (
                          <option key={key} value={key}>{label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div className="p-4 space-y-3 max-h-[400px] overflow-y-auto">
                  {selectedTicket.replies?.map(msg => (
                    <div key={msg.id} className={`rounded-lg p-3 ${
                      msg.isStaff ? 'bg-green-50 mr-6' : 'bg-blue-50 ml-6'
                    }`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium text-gray-700">
                          {msg.isStaff ? 'Admin' : 'Khách hàng'}
                        </span>
                        <span className="text-xs text-gray-400">{formatDate(msg.createdAt)}</span>
                      </div>
                      <p className="text-sm text-gray-800 whitespace-pre-wrap">{msg.message}</p>
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="flex gap-2 mt-2 flex-wrap">
                          {msg.attachments.map((url: string, i: number) => (
                            <a key={i} href={url} target="_blank" rel="noopener noreferrer">
                              <img src={url} alt={`Đính kèm ${i + 1}`} className="w-20 h-20 object-cover rounded-lg border hover:opacity-80 transition" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  {(!selectedTicket.replies || selectedTicket.replies.length === 0) && (
                    <p className="text-center text-gray-400 text-sm py-4">Chưa có phản hồi nào</p>
                  )}
                </div>

                {/* Reply */}
                {selectedTicket.status !== 'closed' && (
                  <div className="p-4 border-t">
                    <div className="flex gap-2">
                      <input
                        value={replyText}
                        onChange={e => setReplyText(e.target.value)}
                        placeholder="Nhập phản hồi..."
                        className="flex-1 px-3 py-2 border rounded-lg text-sm"
                        onKeyDown={e => e.key === 'Enter' && handleReply()}
                      />
                      <button
                        onClick={handleReply}
                        disabled={replying || !replyText.trim()}
                        className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 transition-colors"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-xl border p-12 text-center text-gray-500">
                <MessageSquare className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>Chọn một ticket để xem chi tiết</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {toast && (
        <div className={`fixed bottom-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white ${toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
          {toast.message}
        </div>
      )}
    </AdminLayout>
  );
}
