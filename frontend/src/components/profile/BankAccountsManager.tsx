'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import {
  CreditCard,
  Building,
  Pencil,
  Trash2,
  Plus,
  Star,
  CheckCircle,
  Wallet,
} from 'lucide-react';
import api from '@/lib/api';

// Interface cho ngân hàng từ VietQR API
interface VietQRBank {
  id: number;
  name: string;
  code: string;
  bin: string;
  shortName: string;
  logo: string;
  transferSupported: number;
  lookupSupported: number;
}

// Interface cho tài khoản ngân hàng
export interface BankAccount {
  bankAccountId: number;
  bankCode: string;
  bankName: string;
  bankShortName: string;
  bankLogo: string | null;
  accountNumber: string;
  accountHolderName: string;
  isDefault: boolean;
  isVerified: boolean;
  createdAt: string;
}

interface BankAccountsManagerProps {
  onToast: (message: string, type: 'success' | 'error') => void;
}

export function BankAccountsManager({ onToast }: BankAccountsManagerProps) {
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [banks, setBanks] = useState<VietQRBank[]>([]);
  const [loadingBanks, setLoadingBanks] = useState(false);

  // Dialog states
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<BankAccount | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [form, setForm] = useState({
    bankCode: '',
    bankName: '',
    bankShortName: '',
    bankLogo: '',
    accountNumber: '',
    accountHolderName: '',
    isDefault: false,
  });

  useEffect(() => {
    fetchBankAccounts();
    fetchBankList();
  }, []);

  const fetchBankAccounts = async () => {
    try {
      const res = await api.get('/bank-accounts');
      const data = res.data?.data || res.data || [];
      setBankAccounts(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching bank accounts:', error);
      setBankAccounts([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchBankList = async () => {
    setLoadingBanks(true);
    
    // Ví điện tử MoMo và ZaloPay
    const eWallets: VietQRBank[] = [
      { 
        id: 9999, 
        name: 'Ví MoMo', 
        code: 'MOMO', 
        bin: 'MOMO', 
        shortName: 'MoMo', 
        logo: 'https://upload.wikimedia.org/wikipedia/vi/f/fe/MoMo_Logo.png', 
        transferSupported: 1, 
        lookupSupported: 0 
      },
      { 
        id: 9998, 
        name: 'Ví ZaloPay', 
        code: 'ZALOPAY', 
        bin: 'ZALOPAY', 
        shortName: 'ZaloPay', 
        logo: 'https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-ZaloPay-Square.png', 
        transferSupported: 1, 
        lookupSupported: 0 
      },
    ];
    
    try {
      const res = await fetch('https://api.vietqr.io/v2/banks');
      const data = await res.json();
      if (data.code === '00' && data.data) {
        const sortedBanks = data.data.sort((a: VietQRBank, b: VietQRBank) => {
          if (a.transferSupported !== b.transferSupported) {
            return b.transferSupported - a.transferSupported;
          }
          return a.shortName.localeCompare(b.shortName);
        });
        // Thêm ví điện tử lên đầu danh sách
        setBanks([...eWallets, ...sortedBanks]);
      }
    } catch (error) {
      console.error('Error fetching bank list:', error);
      // Fallback với ví điện tử
      setBanks([
        ...eWallets,
        { id: 1, name: 'Ngân hàng TMCP Ngoại Thương Việt Nam', code: 'VCB', bin: '970436', shortName: 'Vietcombank', logo: 'https://cdn.vietqr.io/img/VCB.png', transferSupported: 1, lookupSupported: 1 },
        { id: 2, name: 'Ngân hàng TMCP Kỹ thương Việt Nam', code: 'TCB', bin: '970407', shortName: 'Techcombank', logo: 'https://cdn.vietqr.io/img/TCB.png', transferSupported: 1, lookupSupported: 1 },
        { id: 3, name: 'Ngân hàng TMCP Quân đội', code: 'MB', bin: '970422', shortName: 'MBBank', logo: 'https://cdn.vietqr.io/img/MB.png', transferSupported: 1, lookupSupported: 1 },
        { id: 4, name: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam', code: 'BIDV', bin: '970418', shortName: 'BIDV', logo: 'https://cdn.vietqr.io/img/BIDV.png', transferSupported: 1, lookupSupported: 1 },
        { id: 5, name: 'Ngân hàng TMCP Á Châu', code: 'ACB', bin: '970416', shortName: 'ACB', logo: 'https://cdn.vietqr.io/img/ACB.png', transferSupported: 1, lookupSupported: 1 },
      ]);
    } finally {
      setLoadingBanks(false);
    }
  };

  const handleBankSelect = (bankCode: string) => {
    const bank = banks.find(b => b.code === bankCode);
    if (bank) {
      setForm({
        ...form,
        bankCode: bank.code,
        bankName: bank.name,
        bankShortName: bank.shortName,
        bankLogo: bank.logo,
      });
    }
  };

  const resetForm = () => {
    setForm({
      bankCode: '',
      bankName: '',
      bankShortName: '',
      bankLogo: '',
      accountNumber: '',
      accountHolderName: '',
      isDefault: false,
    });
  };

  const openAddDialog = () => {
    resetForm();
    setShowAddDialog(true);
  };

  const openEditDialog = (account: BankAccount) => {
    setSelectedAccount(account);
    setForm({
      bankCode: account.bankCode,
      bankName: account.bankName,
      bankShortName: account.bankShortName,
      bankLogo: account.bankLogo || '',
      accountNumber: account.accountNumber,
      accountHolderName: account.accountHolderName,
      isDefault: account.isDefault,
    });
    setShowEditDialog(true);
  };

  const openDeleteDialog = (account: BankAccount) => {
    setSelectedAccount(account);
    setShowDeleteDialog(true);
  };

  const handleAdd = async () => {
    if (!form.bankCode || !form.accountNumber || !form.accountHolderName) {
      onToast('Vui lòng điền đầy đủ thông tin', 'error');
      return;
    }

    setSaving(true);
    try {
      await api.post('/bank-accounts', {
        bankCode: form.bankCode,
        bankName: form.bankName,
        bankShortName: form.bankShortName,
        bankLogo: form.bankLogo || undefined,
        accountNumber: form.accountNumber,
        accountHolderName: form.accountHolderName.toUpperCase(),
        isDefault: form.isDefault,
      });
      await fetchBankAccounts();
      setShowAddDialog(false);
      onToast('Đã thêm tài khoản ngân hàng', 'success');
    } catch (error: any) {
      console.error('Error adding bank account:', error);
      onToast(error.response?.data?.message || 'Không thể thêm tài khoản', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async () => {
    if (!selectedAccount || !form.bankCode || !form.accountNumber || !form.accountHolderName) {
      onToast('Vui lòng điền đầy đủ thông tin', 'error');
      return;
    }

    setSaving(true);
    try {
      await api.put(`/bank-accounts/${selectedAccount.bankAccountId}`, {
        bankCode: form.bankCode,
        bankName: form.bankName,
        bankShortName: form.bankShortName,
        bankLogo: form.bankLogo || undefined,
        accountNumber: form.accountNumber,
        accountHolderName: form.accountHolderName.toUpperCase(),
        isDefault: form.isDefault,
      });
      await fetchBankAccounts();
      setShowEditDialog(false);
      onToast('Đã cập nhật tài khoản ngân hàng', 'success');
    } catch (error: any) {
      console.error('Error updating bank account:', error);
      onToast(error.response?.data?.message || 'Không thể cập nhật tài khoản', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedAccount) return;

    setSaving(true);
    try {
      await api.delete(`/bank-accounts/${selectedAccount.bankAccountId}`);
      await fetchBankAccounts();
      setShowDeleteDialog(false);
      onToast('Đã xóa tài khoản ngân hàng', 'success');
    } catch (error: any) {
      console.error('Error deleting bank account:', error);
      onToast(error.response?.data?.message || 'Không thể xóa tài khoản', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (account: BankAccount) => {
    if (account.isDefault) return;

    try {
      await api.post(`/bank-accounts/${account.bankAccountId}/set-default`);
      await fetchBankAccounts();
      onToast('Đã đặt làm tài khoản mặc định', 'success');
    } catch (error: any) {
      console.error('Error setting default:', error);
      onToast(error.response?.data?.message || 'Không thể đặt làm mặc định', 'error');
    }
  };

  const selectedBank = banks.find(b => b.code === form.bankCode);

  return (
    <>
      <div className="overflow-hidden rounded-md border border-hairline bg-canvas shadow-card">
        <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
          <p className="text-caption text-vv-textMuted uppercase tracking-wide font-semibold flex items-center gap-2">
            <CreditCard className="h-3.5 w-3.5 text-vv-orange" />
            Tài khoản ngân hàng
          </p>
          {bankAccounts.length < 5 && (
            <Button
              variant="outline"
              size="sm"
              onClick={openAddDialog}
              className="h-7 px-3 text-caption flex items-center gap-1.5 rounded-sm border-hairline bg-canvas text-ink hover:bg-surface-soft"
            >
              <Plus className="h-3.5 w-3.5" />
              Thêm
            </Button>
          )}
        </div>
        <div className="p-3 sm:p-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-vv-orange"></div>
            </div>
          ) : bankAccounts.length === 0 ? (
            <div className="grid items-center gap-4 rounded-sm border border-hairline bg-surface-soft p-5 text-center sm:grid-cols-[auto_1fr_auto] sm:text-left">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-sm bg-canvas text-vv-orange sm:mx-0">
                <CreditCard className="h-6 w-6" />
              </div>
              <div>
                <p className="text-body-sm font-medium text-ink">Bạn chưa thêm tài khoản ngân hàng nào</p>
                <p className="mt-1 text-caption-sm text-vv-textMuted">Thêm tài khoản để rút hạt gạo thành tiền khi cần.</p>
              </div>
              <Button
                variant="outline"
                onClick={openAddDialog}
                className="border-hairline bg-canvas text-vv-orange hover:bg-surface-soft"
              >
                <Plus className="h-4 w-4 mr-2" />
                Thêm tài khoản
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {bankAccounts.map((account) => (
                <div
                  key={account.bankAccountId}
                  className={`p-3 sm:p-4 border rounded-sm transition-all ${
                    account.isDefault
                      ? 'border-vv-orange bg-[#fff7f0]'
                      : 'border-hairline hover:border-border-strong'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    {/* Bank Info */}
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {account.bankLogo ? (
                        <img
                          src={account.bankLogo}
                          alt={account.bankShortName}
                          className="w-11 h-11 object-contain rounded-sm bg-white p-1 border border-hairline flex-shrink-0"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-11 h-11 bg-surface-soft rounded-sm flex items-center justify-center flex-shrink-0">
                          <Building className="h-5 w-5 text-vv-textMuted" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-ink text-body-sm sm:text-body-md">
                            {account.bankShortName}
                          </p>
                          {account.isDefault && (
                            <Badge className="bg-vv-orange text-white text-[10px] px-1.5 py-0.5">
                              <Star className="h-2.5 w-2.5 mr-0.5" />
                              Mặc định
                            </Badge>
                          )}
                        </div>
                        <p className="text-body-sm text-ink font-mono tracking-wider">
                          {account.accountNumber}
                        </p>
                        <p className="text-caption-sm text-vv-textMuted uppercase truncate">
                          {account.accountHolderName}
                        </p>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {!account.isDefault && (
                        <button
                          onClick={() => handleSetDefault(account)}
                          className="p-2 rounded-sm text-vv-textMuted hover:text-vv-orange hover:bg-surface-soft active:scale-95 transition-all"
                          title="Đặt làm mặc định"
                        >
                          <Star className="h-5 w-5" />
                        </button>
                      )}
                      <button
                        onClick={() => openEditDialog(account)}
                        className="p-2 rounded-sm text-vv-textMuted hover:text-legal-link hover:bg-surface-soft active:scale-95 transition-all"
                        title="Chỉnh sửa"
                      >
                        <Pencil className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => openDeleteDialog(account)}
                        className="p-2 rounded-sm text-vv-textMuted hover:text-vv-error hover:bg-surface-soft active:scale-95 transition-all"
                        title="Xóa"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {bankAccounts.length < 5 && (
                <p className="text-caption-sm text-vv-textMuted text-center pt-2">
                  Có thể thêm tối đa 5 tài khoản ({5 - bankAccounts.length} còn lại)
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add Bank Account Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Thêm tài khoản ngân hàng</DialogTitle>
            <DialogDescription>
              Thêm tài khoản ngân hàng để nhận tiền rút
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Ngân hàng</Label>
              <Select
                value={form.bankCode}
                onValueChange={handleBankSelect}
              >
                <SelectTrigger>
                  <SelectValue placeholder={loadingBanks ? "Đang tải..." : "Chọn ngân hàng"} />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {banks.map((bank) => (
                    <SelectItem key={bank.code} value={bank.code}>
                      <div className="flex items-center gap-2">
                        <img 
                          src={bank.logo} 
                          alt={bank.shortName}
                          className="w-6 h-6 object-contain"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                        <span>{bank.shortName}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedBank && (
              <div className="flex items-center gap-2 p-2 bg-surface-soft rounded-sm">
                <img src={selectedBank.logo} alt={selectedBank.shortName} className="w-8 h-8 object-contain" />
                <div>
                  <p className="text-body-sm font-medium text-ink">{selectedBank.shortName}</p>
                  <p className="text-caption-sm text-vv-textMuted">{selectedBank.name}</p>
                </div>
              </div>
            )}

            <TextInput
              label="Số tài khoản"
              value={form.accountNumber}
              onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
              placeholder="VD: 9339996927"
            />
            <TextInput
              label="Tên chủ tài khoản"
              value={form.accountHolderName}
              onChange={(e) => setForm({ ...form, accountHolderName: e.target.value.toUpperCase() })}
              placeholder="VD: NGUYEN VAN A"
              className="uppercase"
              helper="Tên phải khớp với tên trên tài khoản ngân hàng"
            />
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isDefault"
                checked={form.isDefault}
                onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                className="rounded border-hairline"
              />
              <Label htmlFor="isDefault" className="text-sm font-normal">
                Đặt làm tài khoản mặc định
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowAddDialog(false)}
              disabled={saving}
            >
              Hủy
            </Button>
            <Button
              onClick={handleAdd}
              disabled={saving || !form.bankCode || !form.accountNumber || !form.accountHolderName}
              className="bg-vv-orange hover:bg-vv-orangeHover text-white"
            >
              {saving ? 'Đang lưu...' : 'Thêm'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Bank Account Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sửa tài khoản ngân hàng</DialogTitle>
            <DialogDescription>
              Cập nhật thông tin tài khoản ngân hàng
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Ngân hàng</Label>
              <Select
                value={form.bankCode}
                onValueChange={handleBankSelect}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn ngân hàng" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {banks.map((bank) => (
                    <SelectItem key={bank.code} value={bank.code}>
                      <div className="flex items-center gap-2">
                        <img 
                          src={bank.logo} 
                          alt={bank.shortName}
                          className="w-6 h-6 object-contain"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                        <span>{bank.shortName}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <TextInput
              label="Số tài khoản"
              value={form.accountNumber}
              onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
              placeholder="VD: 9339996927"
            />
            <TextInput
              label="Tên chủ tài khoản"
              value={form.accountHolderName}
              onChange={(e) => setForm({ ...form, accountHolderName: e.target.value.toUpperCase() })}
              placeholder="VD: NGUYEN VAN A"
              className="uppercase"
            />
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isDefaultEdit"
                checked={form.isDefault}
                onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                className="rounded border-hairline"
              />
              <Label htmlFor="isDefaultEdit" className="text-sm font-normal">
                Đặt làm tài khoản mặc định
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowEditDialog(false)}
              disabled={saving}
            >
              Hủy
            </Button>
            <Button
              onClick={handleEdit}
              disabled={saving || !form.bankCode || !form.accountNumber || !form.accountHolderName}
              className="bg-vv-orange hover:bg-vv-orangeHover text-white"
            >
              {saving ? 'Đang lưu...' : 'Cập nhật'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa tài khoản ngân hàng?</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc muốn xóa tài khoản {selectedAccount?.bankShortName} - {selectedAccount?.accountNumber}?
              Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={saving}
              className="bg-vv-error text-white hover:bg-vv-errorHover"
            >
              {saving ? 'Đang xóa...' : 'Xóa'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
