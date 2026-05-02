'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import StaffLayout from '@/components/layout/StaffLayout';
import { cmsApi } from '@/lib/api';
import { Briefcase, Plus, Edit, Trash2, Eye, EyeOff, X } from 'lucide-react';

interface Career {
  careerId: number;
  title: string;
  department: string;
  location: string;
  employmentType: string;
  description: string;
  requirements: string;
  salary: string;
  isActive: boolean;
  createdAt: string;
}

export default function CareersPage() {
  const router = useRouter();
  const { isAuthenticated, hasPermission } = useAuthStore();
  const [careers, setCareers] = useState<Career[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCareer, setEditingCareer] = useState<Career | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    department: '',
    location: '',
    employmentType: 'full-time',
    description: '',
    requirements: '',
    salary: '',
    isActive: true
  });

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (!hasPermission('cms_careers', 'read')) {
      router.push('/dashboard');
      return;
    }
    fetchCareers();
  }, [isAuthenticated]);

  const fetchCareers = async () => {
    try {
      setLoading(true);
      const response = await cmsApi.getCareers();
      setCareers(response?.data || []);
    } catch (error) {
      console.error('Failed to fetch careers:', error);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingCareer(null);
    setFormData({
      title: '',
      department: '',
      location: '',
      employmentType: 'full-time',
      description: '',
      requirements: '',
      salary: '',
      isActive: true
    });
    setShowModal(true);
  };

  const openEditModal = (career: Career) => {
    setEditingCareer(career);
    setFormData({
      title: career.title,
      department: career.department,
      location: career.location,
      employmentType: career.employmentType,
      description: career.description,
      requirements: career.requirements,
      salary: career.salary || '',
      isActive: career.isActive
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.department) {
      alert('Vui lòng nhập đầy đủ thông tin');
      return;
    }
    try {
      if (editingCareer) {
        if (!hasPermission('cms_careers', 'update')) {
          alert('Bạn không có quyền cập nhật');
          return;
        }
        await cmsApi.updateCareer(editingCareer.careerId, formData);
      } else {
        if (!hasPermission('cms_careers', 'create')) {
          alert('Bạn không có quyền tạo mới');
          return;
        }
        await cmsApi.createCareer(formData);
      }
      setShowModal(false);
      fetchCareers();
    } catch (error) {
      alert('Không thể lưu tin tuyển dụng');
    }
  };

  const handleDelete = async (id: number) => {
    if (!hasPermission('cms_careers', 'delete')) {
      alert('Bạn không có quyền xóa');
      return;
    }
    if (!confirm('Bạn có chắc muốn xóa tin tuyển dụng này?')) return;
    try {
      await cmsApi.deleteCareer(id);
      fetchCareers();
    } catch (error) {
      alert('Không thể xóa');
    }
  };

  const handleToggleActive = async (career: Career) => {
    if (!hasPermission('cms_careers', 'update')) {
      alert('Bạn không có quyền cập nhật');
      return;
    }
    try {
      await cmsApi.updateCareer(career.careerId, { isActive: !career.isActive });
      fetchCareers();
    } catch (error) {
      alert('Không thể cập nhật');
    }
  };

  if (!isAuthenticated) return null;

  return (
    <StaffLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quản lý Tuyển dụng</h1>
            <p className="text-gray-500 mt-1">Quản lý tin tuyển dụng</p>
          </div>
          {hasPermission('cms_careers', 'create') && (
            <button 
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <Plus className="h-4 w-4" />
              Thêm tin
            </button>
          )}
        </div>

        {/* Career List */}
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vị trí</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phòng ban</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Địa chỉ</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Loại</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500">Đang tải...</td>
                  </tr>
                ) : careers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                      <Briefcase className="h-12 w-12 mx-auto text-gray-300 mb-2" />
                      <p>Chưa có tin tuyển dụng</p>
                    </td>
                  </tr>
                ) : (
                  careers.map((career) => (
                    <tr key={career.careerId} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium">{career.title}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{career.department}</td>
                      <td className="px-4 py-3 text-gray-500">{career.location}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 bg-blue-100 text-blue-600 text-xs rounded">
                          {career.employmentType === 'full-time' ? 'Full-time' :
                           career.employmentType === 'part-time' ? 'Part-time' : 'Intern'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 text-xs rounded ${
                          career.isActive 
                            ? 'bg-green-100 text-green-600' 
                            : 'bg-gray-100 text-gray-600'
                        }`}>
                          {career.isActive ? 'Đang tuyển' : 'Đã đóng'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          {hasPermission('cms_careers', 'update') && (
                            <>
                              <button
                                onClick={() => handleToggleActive(career)}
                                className="p-2 hover:bg-gray-100 rounded"
                                title={career.isActive ? 'Đóng tin' : 'Mở tin'}
                              >
                                {career.isActive 
                                  ? <EyeOff className="h-4 w-4 text-gray-500" />
                                  : <Eye className="h-4 w-4 text-green-500" />
                                }
                              </button>
                              <button
                                onClick={() => openEditModal(career)}
                                className="p-2 hover:bg-gray-100 rounded"
                              >
                                <Edit className="h-4 w-4 text-blue-500" />
                              </button>
                            </>
                          )}
                          {hasPermission('cms_careers', 'delete') && (
                            <button
                              onClick={() => handleDelete(career.careerId)}
                              className="p-2 hover:bg-gray-100 rounded"
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingCareer ? 'Sửa tin tuyển dụng' : 'Thêm tin tuyển dụng'}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-100 rounded">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Vị trí *</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                    placeholder="VD: Frontend Developer"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Phòng ban *</label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                    placeholder="VD: Engineering"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Địa chỉ</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                    placeholder="VD: Hà Nội"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Loại hình</label>
                  <select
                    value={formData.employmentType}
                    onChange={(e) => setFormData({ ...formData, employmentType: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="full-time">Full-time</option>
                    <option value="part-time">Part-time</option>
                    <option value="intern">Intern</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Mức lương</label>
                <input
                  type="text"
                  value={formData.salary}
                  onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="VD: Thỏa thuận"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Mô tả công việc</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  rows={4}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Yêu cầu</label>
                <textarea
                  value={formData.requirements}
                  onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  rows={4}
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="rounded"
                />
                <label htmlFor="isActive" className="text-sm">Đang tuyển</label>
              </div>
            </div>
            <div className="sticky bottom-0 bg-gray-50 border-t p-4 flex gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-2 border rounded-lg hover:bg-gray-100"
              >
                Hủy
              </button>
              <button
                onClick={handleSubmit}
                className="flex-1 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                {editingCareer ? 'Cập nhật' : 'Tạo mới'}
              </button>
            </div>
          </div>
        </div>
      )}
    </StaffLayout>
  );
}
