'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import {
  Target,
  Upload,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  Gift,
  Camera,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Hash,
  Wallet,
  Info,
  Link2,
  FileText,
  Image as ImageIcon,
  Ban,
} from 'lucide-react';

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
  category: string;
  proofType: string;
  requiresProof: boolean;
  completedCount: number;
  maxTotal: number | null;
  expiresAt: string | null;
  userSubmissions: number;
  userStatus: 'available' | 'pending' | 'completed' | 'full';
}

interface Submission {
  submissionId: number;
  missionId: number;
  proofImageUrl: string;
  proofLink: string;
  note: string;
  status: 'pending' | 'approved' | 'rejected';
  rewardXu: number;
  rejectReason: string;
  createdAt: string;
}

function Linkify({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <span className={className}>
      {parts.map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-orange-600 underline break-all">{part}</a>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </span>
  );
}

const categoryConfig: Record<string, { label: string; color: string }> = {
  social: { label: 'Mạng xã hội', color: 'bg-blue-100 text-blue-700' },
  shopping: { label: 'Mua sắm', color: 'bg-green-100 text-green-700' },
  referral: { label: 'Giới thiệu', color: 'bg-purple-100 text-purple-700' },
  other: { label: 'Khác', color: 'bg-gray-100 text-gray-600' },
};

export default function MissionsPage() {
  const { isAuthenticated } = useAuthStore();
  const [missions, setMissions] = useState<Mission[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [banned, setBanned] = useState(false);
  const [tab, setTab] = useState<'missions' | 'history'>('missions');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [selectedMission, setSelectedMission] = useState<Mission | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [proofImage, setProofImage] = useState('');
  const [proofLink, setProofLink] = useState('');
  const [note, setNote] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isAuthenticated) loadData();
  }, [isAuthenticated]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [missionsRes, submissionsRes] = await Promise.all([
        api.get('/missions'),
        api.get('/missions/my-submissions'),
      ]);
      setMissions((missionsRes.data.data || missionsRes.data) as Mission[]);
      setSubmissions((submissionsRes.data.data || submissionsRes.data) as Submission[]);
      setBanned(false);
    } catch (err: unknown) {
      const e = err as { response?: { status?: number } };
      if (e?.response?.status === 403) setBanned(true);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('Ảnh tối đa 5MB'); return; }
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      // Delete Content-Type so browser sets multipart/form-data with boundary
      const res = await api.post('/media/upload', formData, {
        headers: { 'Content-Type': undefined as unknown as string },
      });
      setProofImage(res.data.data?.url || res.data.url);
    } catch {
      setError('Upload ảnh thất bại');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedMission) return;
    if (selectedMission.requiresProof && !proofImage && !proofLink) {
      setError('Vui lòng gửi minh chứng (ảnh hoặc link)');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await api.post('/missions/submit', {
        missionId: selectedMission.missionId,
        proofImageUrl: proofImage || undefined,
        proofLink: proofLink || undefined,
        note: note || undefined,
      });
      setSuccess('Đã gửi minh chứng thành công! Nhân viên sẽ duyệt trong thời gian sớm nhất.');
      setSelectedMission(null);
      setProofImage('');
      setProofLink('');
      setNote('');
      await loadData();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Gửi thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  if (banned) {
    return (
      <div className="max-w-lg mx-auto text-center py-20">
        <Ban className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-gray-900">Tài khoản bị giới hạn</h2>
        <p className="text-sm text-gray-500 mt-1">Bạn đã bị chặn khỏi hệ thống nhiệm vụ. Liên hệ hỗ trợ nếu cần.</p>
      </div>
    );
  }

  const budgetPercent = (m: Mission) => m.budget > 0 ? Math.min(100, Math.round(m.budgetUsed / m.budget * 100)) : 0;

  return (
    <div className="max-w-2xl mx-auto space-y-4 pt-4 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-5 text-white">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-white/20">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Nhiệm vụ mở rộng</h1>
            <p className="text-sm text-white/80">Hoàn thành nhiệm vụ, nhận hạt gạo thưởng ngay</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 mt-5 text-sm">
          <div className="bg-white/20 backdrop-blur-sm rounded-xl px-3 py-3 text-center">
            <p className="text-white/70 text-xs mb-1">Đang mở</p>
            <p className="text-lg font-bold">{missions.filter(m => m.userStatus === 'available').length}</p>
          </div>
          <div className="bg-white/20 backdrop-blur-sm rounded-xl px-3 py-3 text-center">
            <p className="text-white/70 text-xs mb-1">Chờ duyệt</p>
            <p className="text-lg font-bold">{submissions.filter(s => s.status === 'pending').length}</p>
          </div>
          <div className="bg-white/20 backdrop-blur-sm rounded-xl px-3 py-3 text-center">
            <p className="text-white/70 text-xs mb-1">Đã nhận</p>
            <p className="text-lg font-bold text-green-300">{submissions.filter(s => s.status === 'approved').reduce((sum, s) => sum + s.rewardXu, 0)} hạt gạo</p>
          </div>
        </div>
      </div>

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> {success}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
        <button
          onClick={() => setTab('missions')}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition ${tab === 'missions' ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}
        >
          Nhiệm vụ ({missions.length})
        </button>
        <button
          onClick={() => setTab('history')}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition ${tab === 'history' ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}
        >
          Lịch sử ({submissions.length})
        </button>
      </div>

      {/* Missions list */}
      {tab === 'missions' && (
        <div className="space-y-3">
          {missions.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <Target className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p className="font-medium">Chưa có nhiệm vụ nào</p>
              <p className="text-xs mt-1">Quay lại sau nhé!</p>
            </div>
          ) : (
            missions.map((m) => {
              const isExpanded = expandedId === m.missionId;
              const cat = categoryConfig[m.category] || categoryConfig.other;
              const statusMap = {
                available: { label: 'Làm ngay', bg: 'bg-orange-500 hover:bg-orange-600 text-white' },
                pending: { label: 'Đang chờ duyệt', bg: 'bg-amber-100 text-amber-700 cursor-default' },
                completed: { label: 'Đã hoàn thành', bg: 'bg-green-100 text-green-700 cursor-default' },
                full: { label: 'Đã hết slot', bg: 'bg-gray-100 text-gray-500 cursor-default' },
              };
              const status = statusMap[m.userStatus];

              return (
                <div key={m.missionId} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  {/* Header */}
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${cat.color}`}>{cat.label}</span>
                          {m.missionCode && (
                            <span className="flex items-center gap-0.5 text-[10px] text-gray-400 font-mono">
                              <Hash className="w-3 h-3" />{m.missionCode}
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-gray-900 text-sm">{m.title}</h3>
                        {m.description && <p className="text-xs text-gray-500 mt-1">{m.description}</p>}
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="flex items-center gap-1 px-2.5 py-1 bg-orange-50 rounded-lg">
                          <Gift className="w-3.5 h-3.5 text-orange-500" />
                          <span className="text-sm font-bold text-orange-600">+{m.rewardXu}</span>
                          <span className="text-xs text-orange-400">hạt gạo</span>
                        </div>
                      </div>
                    </div>

                    {/* Meta info */}
                    <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-gray-400">
                      {m.maxPerUser && <span>Tối đa {m.maxPerUser} lần/người</span>}
                      {m.maxTotal && <span>Còn {Math.max(0, m.maxTotal - m.completedCount)} slot</span>}
                      {m.expiresAt && <span>HSD: {new Date(m.expiresAt).toLocaleDateString('vi-VN')}</span>}
                      {m.budget > 0 && (
                        <span className="flex items-center gap-1">
                          <Wallet className="w-3 h-3" />
                          Ngân sách: {budgetPercent(m)}% đã dùng
                        </span>
                      )}
                    </div>

                    {/* Budget bar */}
                    {m.budget > 0 && (
                      <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${budgetPercent(m) >= 90 ? 'bg-red-400' : 'bg-orange-400'}`}
                          style={{ width: `${budgetPercent(m)}%` }}
                        />
                      </div>
                    )}

                    {/* Notes */}
                    {m.notes && (
                      <div className="mt-3 flex items-start gap-2 p-2.5 bg-amber-50 rounded-lg border border-amber-100">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 flex-shrink-0" />
                        <p className="text-xs text-amber-700">{m.notes}</p>
                      </div>
                    )}

                    {/* Expand / Action */}
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : m.missionId)}
                        className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        {isExpanded ? 'Ẩn hướng dẫn' : 'Xem hướng dẫn'}
                      </button>
                      <button
                        onClick={() => {
                          if (m.userStatus === 'available') {
                            setSelectedMission(m);
                            setError('');
                            setSuccess('');
                          }
                        }}
                        disabled={m.userStatus !== 'available'}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${status.bg}`}
                      >
                        {status.label}
                      </button>
                    </div>
                  </div>

                  {/* Expanded instructions */}
                  {isExpanded && m.instructions && (
                    <div className="px-4 pb-4 -mt-1">
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <p className="text-xs font-medium text-gray-700 mb-1.5 flex items-center gap-1">
                          <Info className="w-3.5 h-3.5" /> Hướng dẫn thực hiện
                        </p>
                        <div className="text-xs text-gray-600 whitespace-pre-line leading-relaxed"><Linkify text={m.instructions} /></div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* History */}
      {tab === 'history' && (
        <div className="space-y-3">
          {submissions.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <Clock className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p className="font-medium">Chưa có lịch sử</p>
              <p className="text-xs mt-1">Hãy hoàn thành nhiệm vụ đầu tiên!</p>
            </div>
          ) : (
            submissions.map((s) => {
              const missionTitle = missions.find(m => m.missionId === s.missionId)?.title || `Nhiệm vụ #${s.missionId}`;
              return (
                <div key={s.submissionId} className="bg-white rounded-xl border border-gray-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{missionTitle}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {new Date(s.createdAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                      s.status === 'approved' ? 'bg-green-100 text-green-700' :
                      s.status === 'rejected' ? 'bg-red-100 text-red-700' :
                      'bg-amber-100 text-amber-700'
                    }`}>
                      {s.status === 'approved' ? `+${s.rewardXu} hạt gạo` :
                       s.status === 'rejected' ? 'Từ chối' : 'Chờ duyệt'}
                    </span>
                  </div>
                  {s.proofImageUrl && (
                    <img src={s.proofImageUrl} alt="proof" className="mt-3 rounded-lg max-h-40 object-cover border border-gray-100" />
                  )}
                  {s.proofLink && (
                    <a href={s.proofLink} target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center gap-1 text-xs text-blue-500 hover:underline">
                      <Link2 className="w-3 h-3" /> {s.proofLink}
                    </a>
                  )}
                  {s.note && <p className="mt-2 text-xs text-gray-500">{s.note}</p>}
                  {s.rejectReason && (
                    <div className="mt-2 flex items-start gap-1.5 p-2 bg-red-50 rounded-md">
                      <XCircle className="w-3.5 h-3.5 text-red-400 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-red-600">Lý do: {s.rejectReason}</p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Submit modal */}
      {selectedMission && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setSelectedMission(null)}>
          <div className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            {/* Modal header */}
            <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-gray-900">{selectedMission.title}</h3>
                  </div>
                  {selectedMission.missionCode && (
                    <p className="text-xs text-gray-400 font-mono mt-0.5">#{selectedMission.missionCode}</p>
                  )}
                </div>
                <div className="flex items-center gap-1 px-3 py-1.5 bg-orange-50 rounded-lg">
                  <Gift className="w-4 h-4 text-orange-500" />
                  <span className="font-bold text-orange-600">+{selectedMission.rewardXu} hạt gạo</span>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {/* Instructions */}
              {selectedMission.instructions && (
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
                  <p className="text-xs font-semibold text-blue-700 mb-1.5 flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" /> Hướng dẫn
                  </p>
                  <div className="text-xs text-blue-600 whitespace-pre-line leading-relaxed"><Linkify text={selectedMission.instructions} /></div>
                </div>
              )}

              {/* Notes */}
              {selectedMission.notes && (
                <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-lg border border-amber-100">
                  <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-amber-700">{selectedMission.notes}</p>
                </div>
              )}

              {/* Proof upload */}
              {selectedMission.requiresProof && (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-gray-700">Gửi minh chứng</p>

                  {/* Upload notes */}
                  {selectedMission.uploadNotes && (
                    <div className="flex items-start gap-2 p-2.5 bg-gray-50 rounded-lg">
                      <Info className="w-3.5 h-3.5 text-gray-400 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-gray-500">{selectedMission.uploadNotes}</p>
                    </div>
                  )}

                  {/* Image upload */}
                  <input type="file" ref={fileInputRef} accept="image/*" onChange={handleImageUpload} className="hidden" />
                  {proofImage ? (
                    <div className="relative">
                      <img src={proofImage} alt="proof" className="w-full rounded-xl max-h-56 object-cover border border-gray-100" />
                      <button
                        onClick={() => setProofImage('')}
                        className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1 hover:bg-black/80"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingImage}
                      className="w-full border-2 border-dashed border-gray-200 rounded-xl p-8 text-center hover:border-orange-300 hover:bg-orange-50/50 transition group"
                    >
                      {uploadingImage ? (
                        <Loader2 className="w-8 h-8 mx-auto animate-spin text-orange-400" />
                      ) : (
                        <>
                          <Camera className="w-8 h-8 mx-auto text-gray-300 mb-2 group-hover:text-orange-400 transition" />
                          <p className="text-sm text-gray-500 font-medium">Chụp hoặc chọn ảnh minh chứng</p>
                          <p className="text-xs text-gray-400 mt-1">Hỗ trợ JPG, PNG (tối đa 5MB)</p>
                        </>
                      )}
                    </button>
                  )}

                  {/* Link proof */}
                  <div className="relative">
                    <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="url"
                      value={proofLink}
                      onChange={(e) => setProofLink(e.target.value)}
                      placeholder="Hoặc dán link bài đăng..."
                      className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                </div>
              )}

              {/* Note */}
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú thêm (tuỳ chọn)..."
                rows={2}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
              />

              {error && (
                <div className="flex items-center gap-2 p-2.5 bg-red-50 rounded-lg">
                  <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                  <p className="text-xs text-red-600">{error}</p>
                </div>
              )}
            </div>

            {/* Modal footer */}
            <div className="sticky bottom-0 bg-white border-t border-gray-100 px-5 py-4 flex gap-3">
              <button
                onClick={() => setSelectedMission(null)}
                className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition"
              >
                Huỷ
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl text-sm font-semibold hover:shadow-lg disabled:opacity-50 transition flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {submitting ? 'Đang gửi...' : 'Gửi minh chứng'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
