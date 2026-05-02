'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import AdminLayout from '@/components/layout/AdminLayout';
import Image from 'next/image';
import {
  Plus, Edit2, Trash2, Eye, Check, X, Ban, UserX, RefreshCw,
  ChevronDown, ChevronUp, Search, Filter, Clock, Gift, AlertTriangle,
} from 'lucide-react';

// ─── Types ──────────────────────────────────────────────
interface Mission {
  missionId: number;
  missionCode: string;
  title: string;
  description: string;
  instructions: string;
  imageUrl: string;
  rewardXu: number;
  rewardDescription: string;
  budget: number;
  budgetUsed: number;
  notes: string;
  uploadNotes: string;
  maxPerUser: number | null;
  maxTotal: number | null;
  completedCount: number;
  requiresProof: boolean;
  proofType: string;
  category: string;
  priority: number;
  startsAt: string;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

interface Submission {
  submission_id: number;
  mission_id: number;
  user_id: number;
  proof_image_url: string;
  proof_link: string;
  note: string;
  status: string;
  reward_xu: number;
  reject_reason: string;
  reviewed_by: number;
  reviewed_at: string;
  created_at: string;
  missionTitle: string;
  missionRewardXu: number;
  userName: string;
  userEmail: string;
}

interface BannedUser {
  id: number;
  userId: number;
  reason: string;
  bannedBy: number;
  bannedAt: string;
}

// ─── Main Component ─────────────────────────────────────
export default function MissionsStaffPage() {
  const [tab, setTab] = useState<'submissions' | 'missions' | 'banned'>('submissions');
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [bannedUsers, setBannedUsers] = useState<BannedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [editMission, setEditMission] = useState<Mission | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [reviewModal, setReviewModal] = useState<Submission | null>(null);
  const [banModal, setBanModal] = useState(false);

  const fetchSubmissions = useCallback(async () => {
    try {
      const { data } = await api.get(`/missions/submissions?status=${statusFilter}`);
      setSubmissions(data.data || []);
    } catch { /* ignore */ }
  }, [statusFilter]);

  const fetchMissions = async () => {
    try {
      const { data } = await api.get('/missions/admin/all');
      setMissions(data.data || []);
    } catch { /* ignore */ }
  };

  const fetchBanned = async () => {
    try {
      const { data } = await api.get('/missions/admin/banned');
      setBannedUsers(data.data || []);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchSubmissions(), fetchMissions(), fetchBanned()]).finally(() => setLoading(false));
  }, [fetchSubmissions]);

  // ─── Review ───────────────────────────────────────────
  const handleReview = async (submissionId: number, status: 'approved' | 'rejected', rewardXu?: number, rejectReason?: string) => {
    try {
      await api.put(`/missions/submissions/${submissionId}/review`, {
        status,
        rewardXu: status === 'approved' ? rewardXu : undefined,
        rejectReason: status === 'rejected' ? rejectReason : undefined,
      });
      setReviewModal(null);
      fetchSubmissions();
      fetchMissions();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      alert(error.response?.data?.message || 'Lỗi');
    }
  };

  // ─── CRUD Mission ─────────────────────────────────────
  const handleSaveMission = async (formData: Record<string, unknown>) => {
    try {
      if (editMission) {
        await api.put(`/missions/admin/${editMission.missionId}`, formData);
      } else {
        await api.post('/missions/admin', formData);
      }
      setEditMission(null);
      setShowCreateModal(false);
      fetchMissions();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      alert(error.response?.data?.message || 'Lỗi');
    }
  };

  const handleDeleteMission = async (id: number) => {
    if (!confirm('Xóa nhiệm vụ này?')) return;
    try {
      await api.delete(`/missions/admin/${id}`);
      fetchMissions();
    } catch { /* ignore */ }
  };

  // ─── Ban ──────────────────────────────────────────────
  const handleBan = async (userId: number, reason: string) => {
    try {
      await api.post('/missions/admin/ban', { userId, reason });
      setBanModal(false);
      fetchBanned();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      alert(error.response?.data?.message || 'Lỗi');
    }
  };

  const handleUnban = async (userId: number) => {
    if (!confirm('Bỏ chặn user này?')) return;
    try {
      await api.delete(`/missions/admin/ban/${userId}`);
      fetchBanned();
    } catch { /* ignore */ }
  };

  const filteredSubmissions = submissions.filter(s => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (s.userName?.toLowerCase().includes(q) || s.missionTitle?.toLowerCase().includes(q) || s.userEmail?.toLowerCase().includes(q));
  });

  const pendingCount = submissions.length;

  return (
    <AdminLayout>
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nhiệm vụ mở rộng</h1>
          <p className="text-sm text-gray-500 mt-1">Quản lý nhiệm vụ, duyệt minh chứng, cộng hạt gạo</p>
        </div>
        <button onClick={() => { fetchSubmissions(); fetchMissions(); fetchBanned(); }} className="p-2 hover:bg-gray-100 rounded-lg">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
        {[
          { key: 'submissions', label: `Duyệt minh chứng${statusFilter === 'pending' && pendingCount > 0 ? ` (${pendingCount})` : ''}`, icon: Eye },
          { key: 'missions', label: `Quản lý nhiệm vụ (${missions.length})`, icon: Gift },
          { key: 'banned', label: `Chặn user (${bannedUsers.length})`, icon: Ban },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition-all ${
              tab === t.key ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Đang tải...</div>
      ) : (
        <>
          {/* ─── TAB 1: Submissions Review ─── */}
          {tab === 'submissions' && (
            <div className="space-y-4">
              {/* Filters */}
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Tìm user, nhiệm vụ..."
                    className="w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  className="border rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                >
                  <option value="pending">Chờ duyệt</option>
                  <option value="approved">Đã duyệt</option>
                  <option value="rejected">Đã từ chối</option>
                  <option value="all">Tất cả</option>
                </select>
              </div>

              {/* Submissions List */}
              {filteredSubmissions.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border">
                  <Clock className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-400">Không có submission nào</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredSubmissions.map(sub => (
                    <div key={sub.submission_id} className="bg-white rounded-xl border p-4 hover:shadow-sm transition-shadow">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              sub.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                              sub.status === 'approved' ? 'bg-green-100 text-green-700' :
                              'bg-red-100 text-red-700'
                            }`}>
                              {sub.status === 'pending' ? 'Chờ duyệt' : sub.status === 'approved' ? 'Đã duyệt' : 'Từ chối'}
                            </span>
                            <span className="text-xs text-gray-400">#{sub.submission_id}</span>
                            <span className="text-xs text-gray-400">{new Date(sub.created_at).toLocaleString('vi-VN')}</span>
                          </div>
                          <p className="font-semibold text-sm text-gray-900">{sub.missionTitle || `Mission #${sub.mission_id}`}</p>
                          <p className="text-xs text-gray-500 mt-0.5">User: {sub.userName || sub.userEmail || `#${sub.user_id}`}</p>
                          {sub.note && <p className="text-xs text-gray-500 mt-1 italic">&quot;{sub.note}&quot;</p>}
                          {sub.reject_reason && <p className="text-xs text-red-500 mt-1">Lý do: {sub.reject_reason}</p>}
                        </div>

                        <div className="flex items-center gap-2 ml-4">
                          {sub.proof_image_url && (
                            <a href={sub.proof_image_url} target="_blank" rel="noopener noreferrer" className="block w-16 h-16 rounded-lg overflow-hidden border flex-shrink-0">
                              <Image src={sub.proof_image_url} alt="proof" width={64} height={64} className="w-full h-full object-cover" />
                            </a>
                          )}
                          {sub.proof_link && (
                            <a href={sub.proof_link} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 underline">Link</a>
                          )}
                          {sub.status === 'pending' && (
                            <div className="flex gap-1.5 ml-2">
                              <button
                                onClick={() => setReviewModal(sub)}
                                className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100"
                                title="Duyệt"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  const reason = prompt('Lý do từ chối:');
                                  if (reason !== null) handleReview(sub.submission_id, 'rejected', undefined, reason);
                                }}
                                className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"
                                title="Từ chối"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── TAB 2: Mission CRUD ─── */}
          {tab === 'missions' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  onClick={() => { setEditMission(null); setShowCreateModal(true); }}
                  className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600"
                >
                  <Plus className="w-4 h-4" /> Tạo nhiệm vụ
                </button>
              </div>

              {missions.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border">
                  <p className="text-gray-400">Chưa có nhiệm vụ nào</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {missions.map(m => (
                    <MissionCard key={m.missionId} mission={m} onEdit={() => { setEditMission(m); setShowCreateModal(true); }} onDelete={() => handleDeleteMission(m.missionId)} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── TAB 3: Banned Users ─── */}
          {tab === 'banned' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  onClick={() => setBanModal(true)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-red-500 text-white rounded-xl text-sm font-medium hover:bg-red-600"
                >
                  <UserX className="w-4 h-4" /> Chặn user
                </button>
              </div>

              {bannedUsers.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border">
                  <p className="text-gray-400">Chưa có user nào bị chặn</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="text-left px-4 py-3 font-medium text-gray-600">User ID</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-600">Lý do</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-600">Ngày chặn</th>
                        <th className="text-right px-4 py-3 font-medium text-gray-600">Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bannedUsers.map(b => (
                        <tr key={b.id} className="border-b last:border-0 hover:bg-gray-50">
                          <td className="px-4 py-3 font-mono">#{b.userId}</td>
                          <td className="px-4 py-3 text-gray-600">{b.reason || '—'}</td>
                          <td className="px-4 py-3 text-gray-500">{new Date(b.bannedAt).toLocaleDateString('vi-VN')}</td>
                          <td className="px-4 py-3 text-right">
                            <button onClick={() => handleUnban(b.userId)} className="text-xs text-blue-600 hover:underline">Bỏ chặn</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ─── Review Modal ─── */}
      {reviewModal && (
        <ReviewModal
          submission={reviewModal}
          onClose={() => setReviewModal(null)}
          onReview={handleReview}
        />
      )}

      {/* ─── Create/Edit Mission Modal ─── */}
      {showCreateModal && (
        <MissionFormModal
          mission={editMission}
          onClose={() => { setShowCreateModal(false); setEditMission(null); }}
          onSave={handleSaveMission}
        />
      )}

      {/* ─── Ban Modal ─── */}
      {banModal && (
        <BanModal onClose={() => setBanModal(false)} onBan={handleBan} />
      )}
    </div>
    </AdminLayout>
  );
}

// ─── Mission Card ───────────────────────────────────────
function MissionCard({ mission: m, onEdit, onDelete }: { mission: Mission; onEdit: () => void; onDelete: () => void }) {
  const budgetPct = m.budget > 0 ? Math.round((m.budgetUsed / m.budget) * 100) : 0;

  return (
    <div className="bg-white rounded-xl border p-4">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${m.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
              {m.isActive ? 'Đang mở' : 'Tắt'}
            </span>
            <span className="text-xs text-gray-400 font-mono">#{m.missionCode}</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">{m.category}</span>
          </div>
          <p className="font-semibold text-gray-900">{m.title}</p>
          <p className="text-xs text-gray-500 mt-0.5">{m.description}</p>

          <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
            <span className="text-orange-600 font-semibold">+{m.rewardXu} hạt gạo</span>
            <span>Đã duyệt: {m.completedCount}{m.maxTotal ? `/${m.maxTotal}` : ''}</span>
            <span>Tối đa/user: {m.maxPerUser ?? '∞'}</span>
            {m.budget > 0 && <span>Ngân sách: {budgetPct}% ({m.budgetUsed.toLocaleString()}/{m.budget.toLocaleString()} hạt gạo)</span>}
          </div>
          {m.expiresAt && (
            <p className="text-[10px] text-gray-400 mt-1">Hết hạn: {new Date(m.expiresAt).toLocaleDateString('vi-VN')}</p>
          )}
        </div>

        <div className="flex gap-1.5 ml-4">
          <button onClick={onEdit} className="p-2 hover:bg-gray-100 rounded-lg" title="Sửa">
            <Edit2 className="w-4 h-4 text-gray-400" />
          </button>
          <button onClick={onDelete} className="p-2 hover:bg-red-50 rounded-lg" title="Xóa">
            <Trash2 className="w-4 h-4 text-red-400" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Review Modal ───────────────────────────────────────
function ReviewModal({ submission, onClose, onReview }: {
  submission: Submission;
  onClose: () => void;
  onReview: (id: number, status: 'approved' | 'rejected', rewardXu?: number, reason?: string) => void;
}) {
  const [rewardXu, setRewardXu] = useState(submission.missionRewardXu || 0);
  const [rejectReason, setRejectReason] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="p-6">
          <h3 className="text-lg font-bold mb-4">Duyệt minh chứng #{submission.submission_id}</h3>

          <div className="space-y-3 mb-6">
            <div>
              <p className="text-xs text-gray-500">Nhiệm vụ</p>
              <p className="font-medium">{submission.missionTitle}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">User</p>
              <p className="font-medium">{submission.userName || submission.userEmail || `#${submission.user_id}`}</p>
            </div>
            {submission.note && (
              <div>
                <p className="text-xs text-gray-500">Ghi chú</p>
                <p className="text-sm italic">&quot;{submission.note}&quot;</p>
              </div>
            )}
            {submission.proof_image_url && (
              <div>
                <p className="text-xs text-gray-500 mb-1">Ảnh minh chứng</p>
                <a href={submission.proof_image_url} target="_blank" rel="noopener noreferrer">
                  <Image src={submission.proof_image_url} alt="proof" width={400} height={300} className="rounded-lg border max-h-64 object-contain w-full" />
                </a>
              </div>
            )}
            {submission.proof_link && (
              <div>
                <p className="text-xs text-gray-500">Link minh chứng</p>
                <a href={submission.proof_link} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 underline break-all">{submission.proof_link}</a>
              </div>
            )}
          </div>

          <div className="border-t pt-4 space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-700">Hạt gạo thưởng</label>
              <input type="number" value={rewardXu} onChange={e => setRewardXu(Number(e.target.value))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Lý do từ chối (nếu từ chối)</label>
              <input type="text" value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="VD: Ảnh không rõ, bài đăng ẩn danh..." className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => onReview(submission.submission_id, 'approved', rewardXu)}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-green-500 text-white rounded-xl font-medium hover:bg-green-600"
              >
                <Check className="w-4 h-4" /> Duyệt (+{rewardXu} hạt gạo)
              </button>
              <button
                onClick={() => onReview(submission.submission_id, 'rejected', undefined, rejectReason)}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-red-500 text-white rounded-xl font-medium hover:bg-red-600"
              >
                <X className="w-4 h-4" /> Từ chối
              </button>
            </div>
            <button onClick={onClose} className="w-full py-2 text-sm text-gray-500 hover:text-gray-700">Đóng</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Mission Form Modal ─────────────────────────────────
function MissionFormModal({ mission, onClose, onSave }: {
  mission: Mission | null;
  onClose: () => void;
  onSave: (data: Record<string, unknown>) => void;
}) {
  const [form, setForm] = useState({
    missionCode: mission?.missionCode || '',
    title: mission?.title || '',
    description: mission?.description || '',
    instructions: mission?.instructions || '',
    imageUrl: mission?.imageUrl || '',
    rewardXu: mission?.rewardXu || 0,
    rewardDescription: mission?.rewardDescription || '',
    budget: mission?.budget || 0,
    notes: mission?.notes || '',
    uploadNotes: mission?.uploadNotes || '',
    maxPerUser: mission?.maxPerUser ?? 1,
    maxTotal: mission?.maxTotal || '',
    requiresProof: mission?.requiresProof ?? true,
    proofType: mission?.proofType || 'screenshot',
    category: mission?.category || 'social',
    priority: mission?.priority || 0,
    isActive: mission?.isActive ?? true,
    startsAt: mission?.startsAt ? new Date(mission.startsAt).toISOString().slice(0, 16) : '',
    expiresAt: mission?.expiresAt ? new Date(mission.expiresAt).toISOString().slice(0, 16) : '',
  });

  const set = (key: string, value: unknown) => setForm(prev => ({ ...prev, [key]: value }));

  const handleSubmit = () => {
    if (!form.title) return alert('Vui lòng nhập tiêu đề');
    onSave({
      ...form,
      maxPerUser: form.maxPerUser || null,
      maxTotal: form.maxTotal || null,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : undefined,
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="p-6">
          <h3 className="text-lg font-bold mb-4">{mission ? 'Sửa nhiệm vụ' : 'Tạo nhiệm vụ mới'}</h3>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="text-sm font-medium text-gray-700">Tiêu đề *</label>
              <input type="text" value={form.title} onChange={e => set('title', e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="VD: Đăng bài review lên Facebook" />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Mã nhiệm vụ</label>
              <input type="text" value={form.missionCode} onChange={e => set('missionCode', e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="VD: NV-001" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Danh mục</label>
              <select value={form.category} onChange={e => set('category', e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm">
                <option value="social">Mạng xã hội</option>
                <option value="referral">Giới thiệu</option>
                <option value="review">Review</option>
                <option value="other">Khác</option>
              </select>
            </div>

            <div className="col-span-2">
              <label className="text-sm font-medium text-gray-700">Mô tả</label>
              <textarea value={form.description} onChange={e => set('description', e.target.value)} rows={2} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="Mô tả ngắn nhiệm vụ" />
            </div>

            <div className="col-span-2">
              <label className="text-sm font-medium text-gray-700">Hướng dẫn thực hiện</label>
              <textarea value={form.instructions} onChange={e => set('instructions', e.target.value)} rows={3} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="Bước 1:... Bước 2:..." />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Hạt gạo thưởng *</label>
              <input type="number" value={form.rewardXu} onChange={e => set('rewardXu', Number(e.target.value))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Ngân sách (hạt gạo)</label>
              <input type="number" value={form.budget} onChange={e => set('budget', Number(e.target.value))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="0 = không giới hạn" />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Tối đa / user</label>
              <input type="number" value={form.maxPerUser} onChange={e => set('maxPerUser', Number(e.target.value))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="0 = không giới hạn" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Tối đa tổng</label>
              <input type="number" value={form.maxTotal} onChange={e => set('maxTotal', Number(e.target.value))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="0 = không giới hạn" />
            </div>

            <div className="col-span-2">
              <label className="text-sm font-medium text-gray-700">Lưu ý (hiển thị cho user)</label>
              <input type="text" value={form.notes} onChange={e => set('notes', e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="VD: Bài đăng phải ở chế độ công khai" />
            </div>

            <div className="col-span-2">
              <label className="text-sm font-medium text-gray-700">Lưu ý khi upload minh chứng</label>
              <input type="text" value={form.uploadNotes} onChange={e => set('uploadNotes', e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="VD: Chụp toàn bộ bài đăng, hiển thị ngày đăng" />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Bắt đầu</label>
              <input type="datetime-local" value={form.startsAt} onChange={e => set('startsAt', e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Hết hạn</label>
              <input type="datetime-local" value={form.expiresAt} onChange={e => set('expiresAt', e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Ưu tiên</label>
              <input type="number" value={form.priority} onChange={e => set('priority', Number(e.target.value))} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div className="flex items-end gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.isActive} onChange={e => set('isActive', e.target.checked)} className="w-4 h-4 rounded" />
                <span className="text-sm">Đang hoạt động</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.requiresProof} onChange={e => set('requiresProof', e.target.checked)} className="w-4 h-4 rounded" />
                <span className="text-sm">Yêu cầu minh chứng</span>
              </label>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button onClick={handleSubmit} className="flex-1 py-2.5 bg-orange-500 text-white rounded-xl font-medium hover:bg-orange-600">
              {mission ? 'Cập nhật' : 'Tạo nhiệm vụ'}
            </button>
            <button onClick={onClose} className="px-6 py-2.5 border rounded-xl text-sm hover:bg-gray-50">Hủy</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Ban Modal ──────────────────────────────────────────
function BanModal({ onClose, onBan }: { onClose: () => void; onBan: (userId: number, reason: string) => void }) {
  const [userId, setUserId] = useState('');
  const [reason, setReason] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
        <div className="p-6">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <UserX className="w-5 h-5 text-red-500" /> Chặn user
          </h3>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-700">User ID</label>
              <input type="number" value={userId} onChange={e => setUserId(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="VD: 123" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Lý do</label>
              <input type="text" value={reason} onChange={e => setReason(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="VD: Gian lận minh chứng" />
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={() => { if (userId) onBan(Number(userId), reason); }} className="flex-1 py-2.5 bg-red-500 text-white rounded-xl font-medium hover:bg-red-600">Chặn</button>
            <button onClick={onClose} className="px-6 py-2.5 border rounded-xl text-sm hover:bg-gray-50">Hủy</button>
          </div>
        </div>
      </div>
    </div>
  );
}
