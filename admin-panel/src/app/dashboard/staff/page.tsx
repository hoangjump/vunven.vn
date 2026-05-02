'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { api } from '@/lib/api';
import {
  Users,
  UserPlus,
  Shield,
  Search,
  Eye,
  Edit,
  UserMinus,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Mail,
  Lock,
  User,
  Phone,
  Plus,
} from 'lucide-react';

interface Permission {
  permissionId?: number;
  module: string;
  canRead: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

interface StaffMember {
  userId: number;
  email: string;
  fullName: string;
  phone: string | null;
  role: string;
  isVerified: boolean;
  createdAt: string;
  permissions: Permission[];
}

interface Module {
  key: string;
  label: string;
  group: string;
}

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  staff: 'Staff',
  user: 'User',
};

const ROLE_COLORS: Record<string, string> = {
  super_admin: 'bg-red-100 text-red-800',
  staff: 'bg-blue-100 text-blue-800',
  user: 'bg-gray-100 text-gray-800',
};

export default function StaffManagementPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [roleFilter, setRoleFilter] = useState<string>('all');

  // Dialog states
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);

  // Add staff states
  const [addMode, setAddMode] = useState<'search' | 'create'>('create');
  const [searchUser, setSearchUser] = useState('');
  const [availableUsers, setAvailableUsers] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [selectedRole, setSelectedRole] = useState<string>('staff');
  const [modules, setModules] = useState<Module[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [saving, setSaving] = useState(false);

  // Create account form
  const [createForm, setCreateForm] = useState({
    email: '',
    password: '',
    fullName: '',
    phone: '',
  });
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchStaff();
      fetchModules();
    }
  }, [isAuthenticated, page, roleFilter]);

  const fetchStaff = async () => {
    try {
      setLoading(true);
      const params: any = { page, limit: 20 };
      if (roleFilter !== 'all') params.role = roleFilter;
      
      const response = await api.get('/admin/staff', { params });
      if (response.data.success) {
        setStaff(response.data.data.staff);
        setTotal(response.data.data.total);
        setTotalPages(response.data.data.totalPages);
      }
    } catch (error) {
      console.error('Failed to fetch staff:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchModules = async () => {
    try {
      const response = await api.get('/admin/staff/config/modules');
      if (response.data.success) {
        setModules(response.data.data.modules);
        setPermissions(response.data.data.modules.map((m: Module) => ({
          module: m.key,
          canRead: true,
          canCreate: false,
          canUpdate: false,
          canDelete: false,
        })));
      }
    } catch (error) {
      console.error('Failed to fetch modules:', error);
    }
  };

  const searchAvailableUsers = async (search: string) => {
    if (!search || search.length < 2) {
      setAvailableUsers([]);
      return;
    }
    try {
      const response = await api.get('/admin/staff/available-users', {
        params: { search, limit: 10 },
      });
      if (response.data.success) {
        setAvailableUsers(response.data.data.users);
      }
    } catch (error) {
      console.error('Failed to search users:', error);
    }
  };

  const handlePromoteUser = async () => {
    if (!selectedUser) {
      alert('Vui lòng chọn người dùng');
      return;
    }

    try {
      setSaving(true);
      const filteredPermissions = permissions;
      
      const response = await api.post('/admin/staff/promote', {
        userId: selectedUser.userId,
        role: selectedRole,
        permissions: filteredPermissions,
      });

      if (response.data.success) {
        alert('Đã thêm nhân viên thành công');
        setShowAddDialog(false);
        setSelectedUser(null);
        setSearchUser('');
        fetchStaff();
      }
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể thêm nhân viên');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAccount = async () => {
    if (!createForm.email || !createForm.password || !createForm.fullName) {
      alert('Vui lòng nhập đầy đủ email, mật khẩu và họ tên');
      return;
    }
    if (createForm.password.length < 6) {
      alert('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }

    try {
      setSaving(true);
      const filteredPermissions = permissions;
      
      const response = await api.post('/admin/staff/create-account', {
        email: createForm.email,
        password: createForm.password,
        fullName: createForm.fullName,
        phone: createForm.phone || undefined,
        role: selectedRole,
        permissions: filteredPermissions,
      });

      if (response.data.success) {
        alert(`Tạo tài khoản thành công!\n\nEmail: ${createForm.email}\nMật khẩu: ${createForm.password}\nVai trò: ${ROLE_LABELS[selectedRole]}\n\n⚠️ Hãy gửi thông tin đăng nhập cho nhân viên.`);
        setShowAddDialog(false);
        setCreateForm({ email: '', password: '', fullName: '', phone: '' });
        fetchStaff();
      } else {
        alert(response.data.message || 'Không thể tạo tài khoản');
      }
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể tạo tài khoản nhân viên');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePermissions = async () => {
    if (!selectedStaff) return;

    try {
      const response = await api.put(`/admin/staff/${selectedStaff.userId}/permissions`, {
        permissions,
      });

      if (response.data.success) {
        alert('Đã cập nhật quyền thành công');
        setShowEditDialog(false);
        fetchStaff();
      }
    } catch (error) {
      alert('Không thể cập nhật quyền');
    }
  };

  const handleDemote = async (userId: number) => {
    if (!confirm('Bạn có chắc muốn hạ cấp nhân viên này về User?')) return;

    try {
      const response = await api.delete(`/admin/staff/${userId}/demote`);
      if (response.data.success) {
        alert('Đã hạ cấp nhân viên thành công');
        fetchStaff();
      }
    } catch (error) {
      alert('Không thể hạ cấp nhân viên');
    }
  };

  const openEditDialog = (member: StaffMember) => {
    setSelectedStaff(member);
    const newPerms = modules.map(m => {
      const existing = member.permissions.find(p => p.module === m.key);
      return existing || {
        module: m.key,
        canRead: false,
        canCreate: false,
        canUpdate: false,
        canDelete: false,
      };
    });
    setPermissions(newPerms);
    setShowEditDialog(true);
  };

  const updatePermission = (module: string, field: keyof Permission, value: boolean) => {
    setPermissions(perms => 
      perms.map(p => 
        p.module === module ? { ...p, [field]: value } : p
      )
    );
  };

  const toggleAllPermissions = (module: string, enable: boolean) => {
    setPermissions(perms =>
      perms.map(p =>
        p.module === module
          ? { ...p, canRead: enable, canCreate: enable, canUpdate: enable, canDelete: enable }
          : p
      )
    );
  };

  const getModulesByGroup = (group: string) => modules.filter(m => m.group === group);

  if (!isAuthenticated) return null;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quản lý Nhân viên</h1>
            <p className="text-gray-600 mt-1">
              Quản lý nhân viên CMS và Social Staff
            </p>
          </div>
          <button 
            onClick={() => setShowAddDialog(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            Thêm Nhân viên
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Users className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Tổng Staff</p>
                <p className="text-xl font-bold">{total}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Shield className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Staff</p>
                <p className="text-xl font-bold">
                  {staff.filter(s => s.role === 'staff').length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <Shield className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Super Admin</p>
                <p className="text-xl font-bold">
                  {staff.filter(s => s.role === 'super_admin').length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filter */}
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="flex gap-4 items-center">
            <label className="font-medium">Lọc theo vai trò:</label>
            <select 
              value={roleFilter} 
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 border rounded-lg"
            >
              <option value="all">Tất cả</option>
              <option value="staff">Staff</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>
        </div>

        {/* Staff Table */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-4 border-b">
            <h2 className="text-lg font-semibold">Danh sách Nhân viên</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">ID</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Họ tên</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Email</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Vai trò</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Quyền hạn</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Ngày tạo</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                      Đang tải...
                    </td>
                  </tr>
                ) : staff.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                      Chưa có nhân viên nào
                    </td>
                  </tr>
                ) : (
                  staff.map((member) => (
                    <tr key={member.userId} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{member.userId}</td>
                      <td className="px-4 py-3">{member.fullName}</td>
                      <td className="px-4 py-3">{member.email}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${ROLE_COLORS[member.role] || 'bg-gray-100'}`}>
                          {ROLE_LABELS[member.role] || member.role}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {member.permissions.slice(0, 3).map((p) => (
                            <span key={p.module} className="px-2 py-1 bg-gray-100 rounded text-xs">
                              {modules.find(m => m.key === p.module)?.label || p.module}
                            </span>
                          ))}
                          {member.permissions.length > 3 && (
                            <span className="px-2 py-1 bg-gray-100 rounded text-xs">
                              +{member.permissions.length - 3}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {new Date(member.createdAt).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => {
                              setSelectedStaff(member);
                              setShowViewDialog(true);
                            }}
                            className="p-2 hover:bg-gray-100 rounded"
                          >
                            <Eye className="h-4 w-4 text-gray-500" />
                          </button>
                          <button
                            onClick={() => openEditDialog(member)}
                            disabled={member.role === 'super_admin'}
                            className="p-2 hover:bg-gray-100 rounded disabled:opacity-50"
                          >
                            <Edit className="h-4 w-4 text-gray-500" />
                          </button>
                          <button
                            onClick={() => handleDemote(member.userId)}
                            disabled={member.role === 'super_admin'}
                            className="p-2 hover:bg-gray-100 rounded disabled:opacity-50"
                          >
                            <UserMinus className="h-4 w-4 text-red-500" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t">
              <p className="text-sm text-gray-500">
                Trang {page} / {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(p => p - 1)}
                  disabled={page === 1}
                  className="p-2 border rounded hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setPage(p => p + 1)}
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

      {/* Add Staff Dialog */}
      {showAddDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="p-6 border-b">
              <h2 className="text-xl font-bold text-gray-900">Thêm Nhân viên</h2>
              <p className="text-gray-500 text-sm mt-1">Tạo tài khoản mới hoặc nâng cấp người dùng có sẵn</p>
            </div>

            {/* Mode Toggle */}
            <div className="px-6 pt-4">
              <div className="flex bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setAddMode('create')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-md text-sm font-medium transition-all ${
                    addMode === 'create'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Plus className="h-4 w-4" />
                  Tạo tài khoản mới
                </button>
                <button
                  onClick={() => setAddMode('search')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-md text-sm font-medium transition-all ${
                    addMode === 'search'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Search className="h-4 w-4" />
                  Nâng cấp user có sẵn
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {/* Mode: Create New Account */}
              {addMode === 'create' && (
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-sm text-blue-700">💡 Tạo tài khoản mới trực tiếp — nhân viên sẽ đăng nhập bằng email & mật khẩu bạn tạo.</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <span className="flex items-center gap-1.5"><User className="h-3.5 w-3.5" /> Họ và tên <span className="text-red-500">*</span></span>
                      </label>
                      <input
                        type="text"
                        value={createForm.fullName}
                        onChange={e => setCreateForm({ ...createForm, fullName: e.target.value })}
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        placeholder="Nguyễn Văn A"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> Số điện thoại</span>
                      </label>
                      <input
                        type="text"
                        value={createForm.phone}
                        onChange={e => setCreateForm({ ...createForm, phone: e.target.value })}
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        placeholder="0901234567"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> Email <span className="text-red-500">*</span></span>
                      </label>
                      <input
                        type="email"
                        value={createForm.email}
                        onChange={e => setCreateForm({ ...createForm, email: e.target.value })}
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        placeholder="nhanvien@vunven.vn"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <span className="flex items-center gap-1.5"><Lock className="h-3.5 w-3.5" /> Mật khẩu <span className="text-red-500">*</span></span>
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={createForm.password}
                          onChange={e => setCreateForm({ ...createForm, password: e.target.value })}
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm pr-20"
                          placeholder="Tối thiểu 6 ký tự"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-700 px-2 py-1"
                        >
                          {showPassword ? 'Ẩn' : 'Hiện'}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$';
                          let pw = '';
                          for (let i = 0; i < 12; i++) pw += chars.charAt(Math.floor(Math.random() * chars.length));
                          setCreateForm({ ...createForm, password: pw });
                          setShowPassword(true);
                        }}
                        className="text-xs text-blue-600 hover:text-blue-800 mt-1"
                      >
                        🎲 Tạo mật khẩu ngẫu nhiên
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Mode: Search Existing User */}
              {addMode === 'search' && (
                <div className="space-y-2">
                  <label className="font-medium text-sm text-gray-700">Tìm kiếm người dùng (chỉ hiện user chưa là staff)</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Nhập email hoặc tên..."
                      value={searchUser}
                      onChange={(e) => {
                        setSearchUser(e.target.value);
                        searchAvailableUsers(e.target.value);
                      }}
                      className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  {availableUsers.length > 0 && (
                    <div className="border rounded-lg max-h-40 overflow-y-auto">
                      {availableUsers.map((user) => (
                        <div
                          key={user.userId}
                          className={`p-3 hover:bg-gray-50 cursor-pointer flex justify-between items-center ${
                            selectedUser?.userId === user.userId ? 'bg-blue-50' : ''
                          }`}
                          onClick={() => {
                            setSelectedUser(user);
                            setSearchUser(user.email);
                            setAvailableUsers([]);
                          }}
                        >
                          <div>
                            <p className="font-medium text-sm">{user.fullName}</p>
                            <p className="text-xs text-gray-500">{user.email}</p>
                          </div>
                          {selectedUser?.userId === user.userId && (
                            <Check className="h-4 w-4 text-blue-600" />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {selectedUser && (
                    <div className="p-3 bg-blue-50 rounded-lg flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">{selectedUser.fullName}</p>
                        <p className="text-xs text-gray-500">{selectedUser.email}</p>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedUser(null);
                          setSearchUser('');
                        }}
                        className="p-1 hover:bg-blue-100 rounded"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Shared: Select Role */}
              <div className="space-y-2">
                <label className="font-medium text-sm text-gray-700">Vai trò</label>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { value: 'staff', label: 'Staff', desc: 'Nhân viên', color: 'blue' },
                  ].map(r => (
                    <button
                      key={r.value}
                      onClick={() => setSelectedRole(r.value)}
                      className={`p-3 rounded-lg border-2 text-left transition-all ${
                        selectedRole === r.value
                          ? `border-${r.color}-500 bg-${r.color}-50`
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className={`text-sm font-semibold ${selectedRole === r.value ? `text-${r.color}-700` : 'text-gray-700'}`}>
                        {r.label}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">{r.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Shared: Permissions */}
              {selectedRole !== 'super_admin' && (
                <div className="space-y-2">
                  <label className="font-medium text-sm text-gray-700">Quyền hạn</label>
                  <div className="border rounded-lg p-4 space-y-3 max-h-60 overflow-y-auto bg-gray-50">
                    <div className="space-y-2">
                      <p className="font-medium text-xs text-gray-500 uppercase tracking-wider">CMS Modules</p>
                      {getModulesByGroup('CMS').map((module) => {
                        const perm = permissions.find(p => p.module === module.key);
                        if (!perm) return null;
                        return (
                          <PermissionRow
                            key={module.key}
                            module={module}
                            permission={perm}
                            onUpdate={updatePermission}
                            onToggleAll={toggleAllPermissions}
                          />
                        );
                      })}
                    </div>
                    <div className="space-y-2">
                      <p className="font-medium text-xs text-gray-500 uppercase tracking-wider">Social Modules</p>
                      {getModulesByGroup('Social').map((module) => {
                        const perm = permissions.find(p => p.module === module.key);
                        if (!perm) return null;
                        return (
                          <PermissionRow
                            key={module.key}
                            module={module}
                            permission={perm}
                            onUpdate={updatePermission}
                            onToggleAll={toggleAllPermissions}
                          />
                        );
                      })}
                    </div>
                    {getModulesByGroup('Bot').length > 0 && (
                      <div className="space-y-2">
                        <p className="font-medium text-xs text-gray-500 uppercase tracking-wider">Bot Modules</p>
                        {getModulesByGroup('Bot').map((module) => {
                          const perm = permissions.find(p => p.module === module.key);
                          if (!perm) return null;
                          return (
                            <PermissionRow
                              key={module.key}
                              module={module}
                              permission={perm}
                              onUpdate={updatePermission}
                              onToggleAll={toggleAllPermissions}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
              {selectedRole === 'super_admin' && (
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                  <p className="text-sm text-purple-700">🔐 Super Admin có toàn quyền truy cập hệ thống — không cần cấu hình quyền riêng.</p>
                </div>
              )}
            </div>

            <div className="p-6 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl">
              <button 
                onClick={() => {
                  setShowAddDialog(false);
                  setSelectedUser(null);
                  setSearchUser('');
                  setCreateForm({ email: '', password: '', fullName: '', phone: '' });
                }}
                className="px-4 py-2.5 border border-gray-300 rounded-lg hover:bg-white text-sm font-medium"
              >
                Hủy
              </button>
              {addMode === 'create' ? (
                <button 
                  onClick={handleCreateAccount}
                  disabled={saving || !createForm.email || !createForm.password || !createForm.fullName}
                  className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium transition-colors"
                >
                  {saving ? <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <UserPlus className="h-4 w-4" />}
                  Tạo tài khoản
                </button>
              ) : (
                <button 
                  onClick={handlePromoteUser}
                  disabled={saving || !selectedUser}
                  className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium transition-colors"
                >
                  {saving ? <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Shield className="h-4 w-4" />}
                  Nâng cấp thành Staff
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Permissions Dialog */}
      {showEditDialog && selectedStaff && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <h2 className="text-xl font-bold">Chỉnh sửa Quyền hạn</h2>
              <p className="text-gray-500 text-sm">{selectedStaff.fullName} ({selectedStaff.email})</p>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-3">
                <h3 className="font-medium text-gray-700">CMS Modules</h3>
                {getModulesByGroup('CMS').map((module) => {
                  const perm = permissions.find(p => p.module === module.key);
                  if (!perm) return null;
                  return (
                    <PermissionRow
                      key={module.key}
                      module={module}
                      permission={perm}
                      onUpdate={updatePermission}
                      onToggleAll={toggleAllPermissions}
                    />
                  );
                })}
              </div>
              
              <div className="space-y-3 pt-4 border-t">
                <h3 className="font-medium text-gray-700">Social Modules</h3>
                {getModulesByGroup('Social').map((module) => {
                  const perm = permissions.find(p => p.module === module.key);
                  if (!perm) return null;
                  return (
                    <PermissionRow
                      key={module.key}
                      module={module}
                      permission={perm}
                      onUpdate={updatePermission}
                      onToggleAll={toggleAllPermissions}
                    />
                  );
                })}
              </div>

              {getModulesByGroup('Bot').length > 0 && (
                <div className="space-y-3 pt-4 border-t">
                  <h3 className="font-medium text-gray-700">Bot Modules</h3>
                  {getModulesByGroup('Bot').map((module) => {
                    const perm = permissions.find(p => p.module === module.key);
                    if (!perm) return null;
                    return (
                      <PermissionRow
                        key={module.key}
                        module={module}
                        permission={perm}
                        onUpdate={updatePermission}
                        onToggleAll={toggleAllPermissions}
                      />
                    );
                  })}
                </div>
              )}
            </div>

            <div className="p-6 border-t flex justify-end gap-3">
              <button 
                onClick={() => setShowEditDialog(false)}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50"
              >
                Hủy
              </button>
              <button 
                onClick={handleUpdatePermissions}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Lưu thay đổi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Staff Dialog */}
      {showViewDialog && selectedStaff && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-lg w-full mx-4">
            <div className="p-6 border-b">
              <h2 className="text-xl font-bold">Chi tiết Nhân viên</h2>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Họ tên</p>
                  <p className="font-medium">{selectedStaff.fullName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="font-medium">{selectedStaff.email}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Vai trò</p>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${ROLE_COLORS[selectedStaff.role]}`}>
                    {ROLE_LABELS[selectedStaff.role]}
                  </span>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Ngày tạo</p>
                  <p>{new Date(selectedStaff.createdAt).toLocaleDateString('vi-VN')}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-500 mb-2">Quyền hạn</p>
                <div className="border rounded-lg p-3 space-y-2">
                  {selectedStaff.permissions.length === 0 ? (
                    <p className="text-gray-500 text-sm">Không có quyền đặc biệt</p>
                  ) : (
                    selectedStaff.permissions.map((perm) => (
                      <div key={perm.module} className="flex items-center justify-between text-sm">
                        <span>{modules.find(m => m.key === perm.module)?.label || perm.module}</span>
                        <div className="flex gap-1">
                          {perm.canRead && <span className="px-2 py-0.5 bg-gray-100 rounded text-xs">Xem</span>}
                          {perm.canCreate && <span className="px-2 py-0.5 bg-gray-100 rounded text-xs">Tạo</span>}
                          {perm.canUpdate && <span className="px-2 py-0.5 bg-gray-100 rounded text-xs">Sửa</span>}
                          {perm.canDelete && <span className="px-2 py-0.5 bg-gray-100 rounded text-xs">Xóa</span>}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="p-6 border-t flex justify-end">
              <button 
                onClick={() => setShowViewDialog(false)}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

// Permission Row Component
function PermissionRow({
  module,
  permission,
  onUpdate,
  onToggleAll,
}: {
  module: Module;
  permission: Permission;
  onUpdate: (module: string, field: keyof Permission, value: boolean) => void;
  onToggleAll: (module: string, enable: boolean) => void;
}) {
  const allEnabled = permission.canRead && permission.canCreate && permission.canUpdate && permission.canDelete;

  return (
    <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={allEnabled}
          onChange={(e) => onToggleAll(module.key, e.target.checked)}
          className="h-4 w-4"
        />
        <span className="font-medium text-sm">{module.label}</span>
      </div>
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-1 text-sm">
          <input
            type="checkbox"
            checked={permission.canRead}
            onChange={(e) => onUpdate(module.key, 'canRead', e.target.checked)}
            className="h-3 w-3"
          />
          Xem
        </label>
        <label className="flex items-center gap-1 text-sm">
          <input
            type="checkbox"
            checked={permission.canCreate}
            onChange={(e) => onUpdate(module.key, 'canCreate', e.target.checked)}
            className="h-3 w-3"
          />
          Tạo
        </label>
        <label className="flex items-center gap-1 text-sm">
          <input
            type="checkbox"
            checked={permission.canUpdate}
            onChange={(e) => onUpdate(module.key, 'canUpdate', e.target.checked)}
            className="h-3 w-3"
          />
          Sửa
        </label>
        <label className="flex items-center gap-1 text-sm">
          <input
            type="checkbox"
            checked={permission.canDelete}
            onChange={(e) => onUpdate(module.key, 'canDelete', e.target.checked)}
            className="h-3 w-3"
          />
          Xóa
        </label>
      </div>
    </div>
  );
}
