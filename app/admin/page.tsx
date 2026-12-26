'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/ui/Navbar';
import {
  SubscriptionTransaction,
  UserProfile,
  FeedSource,
  PaymentGatewaySettings,
  BankAccountConfig,
} from '@/lib/types';
import AdminMapLocationsPanel from '@/components/admin/AdminMapLocationsPanel';
import {
  DEFAULT_PAYMENT_SETTINGS,
  loadPaymentSettingsFromStorage,
  savePaymentSettingsToStorage,
} from '@/lib/payment-settings';
import {
  loadTransactionsFromStorage,
  loadUsersFromStorage,
  saveUsersToStorage,
  getActiveUser,
  verifySubscriptionTransaction,
  toggleUserVerification,
  verifyUserInStorage,
  loadFeedSourcesFromStorage,
  saveFeedSourcesToStorage,
  verifyFeedSourceInStorage,
  deleteFeedSourceFromStorage,
  getActivationUrl,
  resendActivationLink,
  sendActivationEmailApi,
} from '@/lib/subscription-store';
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowLeft,
  Users,
  Coins,
  Store,
  Check,
  X,
  CreditCard,
  Phone,
  Mail,
  RefreshCw,
  Sparkles,
  MapPin,
  FileCheck,
  LayoutDashboard,
  Layers,
  Map,
  Menu,
  ChevronRight,
  Search,
  ExternalLink,
  Trash2,
  Copy,
  Send,
  Pencil,
  Save,
  Plus,
  QrCode,
  Upload,
  RotateCcw,
} from 'lucide-react';

type AdminTab = 'overview' | 'verification' | 'users' | 'feeds' | 'locations' | 'reports' | 'payments';

export default function AdminDashboardPage() {
  const [transactions, setTransactions] = useState<SubscriptionTransaction[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [feedSources, setFeedSources] = useState<FeedSource[]>([]);

  // Side Menu Active Section
  const [activeTab, setActiveTab] = useState<AdminTab>('verification');

  // Sub-tab di Menu Verifikasi: 'payments' (Biaya Langganan) | 'feeds' (Pengajuan Bahan Pakan) | 'users' (Pendaftaran Pengguna Baru)
  const [verificationSubTab, setVerificationSubTab] = useState<'payments' | 'feeds' | 'users'>('payments');

  // Sinkronisasi data pengguna dari Cloud Database (Supabase) via /api/users
  const syncUsersFromCloud = async () => {
    try {
      const res = await fetch('/api/users', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          const localUsers = loadUsersFromStorage();
          const emailMap: Record<string, UserProfile> = {};
          localUsers.forEach((u) => {
            emailMap[u.email.toLowerCase()] = u;
          });
          data.data.forEach((u: UserProfile) => {
            const cleanEmail = (u.email || '').toLowerCase().trim();
            if (cleanEmail) {
              const existing = emailMap[cleanEmail];
              emailMap[cleanEmail] = {
                ...existing,
                ...u,
              };
            }
          });
          const merged = Object.values(emailMap);
          setUsers(merged);
          saveUsersToStorage(merged);
          return merged;
        }
      }
    } catch (err) {
      console.warn('[Admin] Sync users from cloud notice:', err);
    }
    return null;
  };

  const router = useRouter();
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);

  // Sinkronisasi data titik pakan real dari server / Supabase via /api/feed-sources
  const syncFeedsFromCloud = async () => {
    try {
      const res = await fetch('/api/feed-sources', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          const localFeeds = loadFeedSourcesFromStorage();
          const feedMap: Record<string, FeedSource> = {};
          localFeeds.forEach((f) => {
            feedMap[f.id] = f;
          });
          data.data.forEach((f: FeedSource) => {
            const existing = feedMap[f.id];
            feedMap[f.id] = { ...existing, ...f };
          });
          const merged = Object.values(feedMap);
          setFeedSources(merged);
          saveFeedSourcesToStorage(merged);
          return merged;
        }
      }
    } catch (err) {
      console.warn('[Admin] Sync feeds from cloud notice:', err);
    }
    return null;
  };

  // SSR hydration safety & Authentication check
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const active = getActiveUser();
    if (!active || active.role !== 'admin') {
      router.replace('/login');
      return;
    }
    setIsAdminAuthenticated(true);
    setTransactions([...loadTransactionsFromStorage()]);
    setUsers([...loadUsersFromStorage()]);
    setFeedSources([...loadFeedSourcesFromStorage()]);
    const localPay = loadPaymentSettingsFromStorage();
    setPaymentSettings(localPay);
    setPaymentDraft(localPay);
    fetch('/api/payment-settings')
      .then((res) => res.json())
      .then((json) => {
        if (json?.success && json.data) {
          setPaymentSettings(json.data);
          setPaymentDraft(json.data);
          savePaymentSettingsToStorage(json.data);
        }
      })
      .catch(() => {});
    syncUsersFromCloud();
    syncFeedsFromCloud();
  }, [router]);

  // Payment Gateway Settings State (Editable by Admin)
  const [paymentSettings, setPaymentSettings] = useState<PaymentGatewaySettings>(DEFAULT_PAYMENT_SETTINGS);
  const [paymentDraft, setPaymentDraft] = useState<PaymentGatewaySettings>(DEFAULT_PAYMENT_SETTINGS);
  const [isEditingPayments, setIsEditingPayments] = useState(false);
  const [isSavingPaymentSettings, setIsSavingPaymentSettings] = useState(false);

  // Mobile Side Menu Open/Close
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Filters & State
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'peternak' | 'pemilik_pakan'>('all');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [txStatusFilter, setTxStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [feedFilter, setFeedFilter] = useState<'all' | 'pending' | 'verified'>('all');
  const [pendingUserFilter, setPendingUserFilter] = useState<'all' | 'need_admin' | 'need_email'>('all');
  const [activationModalData, setActivationModalData] = useState<{ user: UserProfile; activationUrl: string } | null>(null);
  const [emailDispatchStatus, setEmailDispatchStatus] = useState<{
    status: 'idle' | 'sending' | 'sent' | 'not_configured' | 'error';
    message?: string;
    provider?: string;
  }>({ status: 'idle' });
  const [copiedUserId, setCopiedUserId] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'info'; message: string } | null>(null);

  // Manual refresh helper
  const refreshData = async () => {
    const loadedTxs = loadTransactionsFromStorage();
    const loadedUsers = loadUsersFromStorage();
    const loadedFeeds = loadFeedSourcesFromStorage();
    setTransactions([...loadedTxs]);
    setUsers([...loadedUsers]);
    setFeedSources([...loadedFeeds]);
    await syncUsersFromCloud();
    await syncFeedsFromCloud();
    setNotification({
      type: 'info',
      message: 'Data transaksi, pengguna, dan titik pakan berhasil disinkronisasi dengan Supabase Cloud.',
    });
    setTimeout(() => setNotification(null), 3000);
  };

  // Sinkronisasi realtime jika ada pengajuan pakan atau pembayaran baru dari portal lain
  useEffect(() => {
    const handleSync = () => {
      setTransactions([...loadTransactionsFromStorage()]);
      setUsers([...loadUsersFromStorage()]);
      setFeedSources([...loadFeedSourcesFromStorage()]);
    };
    window.addEventListener('storage', handleSync);
    window.addEventListener('focus', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, []);

  // Handler Verifikasi / Tolak Pembayaran
  const handleVerify = (txId: string, approve: boolean) => {
    setProcessingId(txId);
    try {
      const res = verifySubscriptionTransaction(
        txId,
        approve,
        'Budi Santoso, S.Pt (Admin)'
      );

      refreshData();
      setNotification({
        type: approve ? 'success' : 'info',
        message: approve
          ? `Berhasil memverifikasi langganan ${res.user.name} (${res.user.business_name}). Akun & titik pakan kini aktif terverifikasi!`
          : `Pembayaran langganan untuk ${res.user.name} berhasil ditolak.`,
      });

      setTimeout(() => setNotification(null), 5000);
    } catch (err: unknown) {
      alert(`Gagal memproses verifikasi: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setProcessingId(null);
    }
  };

  // Handler Toggle Verifikasi User Manual
  const handleToggleUser = async (userId: string) => {
    try {
      const updated = toggleUserVerification(userId, 'Administrator be-ternak');
      refreshData();

      // Sinkronkan ke cloud database Supabase
      fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      }).catch((e) => console.warn('Gagal sync ke /api/users:', e));

      setNotification({
        type: 'success',
        message: `Status verifikasi ${updated.name} diubah menjadi: ${
          updated.is_verified ? 'Terverifikasi (Aktif)' : 'Belum Diverifikasi'
        }`,
      });
      setTimeout(() => setNotification(null), 4000);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : String(err));
    }
  };

  // Handler Verifikasi Pengajuan Titik Pakan oleh Admin
  const handleVerifyFeed = (feedId: string, approve: boolean) => {
    setProcessingId(feedId);
    try {
      const updated = verifyFeedSourceInStorage(feedId, approve, 'Administrator be-ternak');
      const loadedFeeds = loadFeedSourcesFromStorage();
      setFeedSources([...loadedFeeds]);

      fetch('/api/feed-sources', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: feedId, is_verified: approve }),
      }).catch(() => {});

      setNotification({
        type: approve ? 'success' : 'info',
        message: approve
          ? `Titik pakan "${updated.name}" dari ${updated.supplier_name || 'Pemilik Pakan'} berhasil diverifikasi! Kini aktif dengan badge centang hijau resmi di peta & katalog.`
          : `Pengajuan titik pakan "${updated.name}" berhasil ditolak/dinonaktifkan.`,
      });

      setTimeout(() => setNotification(null), 5000);
    } catch (err: unknown) {
      alert(`Gagal memverifikasi titik pakan: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setProcessingId(null);
    }
  };

  // Handler Hapus Titik Pakan (permanen di localStorage & Supabase!)
  const handleDeleteFeed = async (feedId: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus data titik pakan ini dari database & peta?')) return;
    setProcessingId(feedId);
    try {
      const res = await fetch(`/api/feed-sources?id=${encodeURIComponent(feedId)}`, {
        method: 'DELETE',
      });
      const json = await res.json().catch(() => ({}));
      deleteFeedSourceFromStorage(feedId);
      setFeedSources((prev) => prev.filter((f) => f.id !== feedId));
      setNotification({
        type: 'info',
        message: json?.deletedFromSupabase
          ? 'Titik pakan berhasil dihapus permanen dari Supabase & peta.'
          : 'Titik pakan berhasil dihapus dari daftar lokal.',
      });
      setTimeout(() => setNotification(null), 3500);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : String(err));
    } finally {
      setProcessingId(null);
    }
  };

  // Handler Toggle Verifikasi Titik Pakan Manual
  const handleToggleFeed = (feedId: string) => {
    const feed = feedSources.find((f) => f.id === feedId);
    if (!feed) return;
    const newStatus = !feed.is_verified;
    verifyFeedSourceInStorage(feedId, newStatus, 'Administrator be-ternak');
    setFeedSources([...loadFeedSourcesFromStorage()]);
    setNotification({
      type: 'success',
      message: `Status verifikasi titik pakan "${feed.name}" diubah menjadi: ${
        newStatus ? 'Terverifikasi (Centang Hijau Aktif)' : 'Belum Diverifikasi'
      }`,
    });
    setTimeout(() => setNotification(null), 3000);
  };

  // Handler Verifikasi Pendaftaran Pengguna Baru oleh Admin
  const handleVerifyUser = (userId: string, approve: boolean) => {
    setProcessingId(userId);
    try {
      const updated = verifyUserInStorage(userId, approve, 'Administrator be-ternak');
      const loadedUsers = loadUsersFromStorage();
      setUsers([...loadedUsers]);

      // Sinkronkan ke cloud database Supabase
      fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      }).catch((e) => console.warn('Gagal sync ke /api/users:', e));

      if (approve) {
        const activationUrl = getActivationUrl(updated);
        setActivationModalData({
          user: updated,
          activationUrl,
        });

        // Trigger pengiriman email aktivasi sesungguhnya via API
        setEmailDispatchStatus({ status: 'sending', message: `Sedang mengirim email aktivasi ke ${updated.email}...` });
        sendActivationEmailApi(updated).then((res) => {
          if (res.success) {
            setEmailDispatchStatus({
              status: 'sent',
              provider: res.provider,
              message: `✓ Email aktivasi berhasil dikirim via ${res.provider?.toUpperCase()} ke ${updated.email}!`,
            });
            setNotification({
              type: 'success',
              message: `✓ Email aktivasi telah dikirimkan ke ${updated.email}!`,
            });
          } else if (res.notConfigured) {
            setEmailDispatchStatus({
              status: 'not_configured',
              message: `Layanan SMTP belum diisi di .env.local. Gunakan tombol di bawah ini untuk aktivasi langsung atau salin link.`,
            });
          } else {
            setEmailDispatchStatus({
              status: 'error',
              message: `Gagal mengirim email: ${res.error}`,
            });
          }
        });
      } else {
        setNotification({
          type: 'info',
          message: `Pendaftaran akun "${updated.name}" ditolak / dinonaktifkan.`,
        });
      }
      setTimeout(() => setNotification(null), 5000);
    } catch (err: unknown) {
      alert(`Gagal memproses verifikasi user: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setProcessingId(null);
    }
  };

  // Handler Kirim Ulang Link Email Aktivasi
  const handleResendUserActivation = (userId: string) => {
    setProcessingId(userId);
    try {
      const res = resendActivationLink(userId);
      setUsers([...loadUsersFromStorage()]);
      setActivationModalData({
        user: res.user,
        activationUrl: res.activationUrl,
      });

      setEmailDispatchStatus({ status: 'sending', message: `Sedang mengirim ulang email ke ${res.user.email}...` });
      sendActivationEmailApi(res.user).then((emailRes) => {
        if (emailRes.success) {
          setEmailDispatchStatus({
            status: 'sent',
            provider: emailRes.provider,
            message: `✓ Email aktivasi baru berhasil dikirim via ${emailRes.provider?.toUpperCase()} ke ${res.user.email}!`,
          });
        } else if (emailRes.notConfigured) {
          setEmailDispatchStatus({
            status: 'not_configured',
            message: `Layanan SMTP belum diisi di .env.local. Gunakan tautan langsung di bawah.`,
          });
        } else {
          setEmailDispatchStatus({
            status: 'error',
            message: `Gagal mengirim email: ${emailRes.error}`,
          });
        }
      });

      setNotification({
        type: 'success',
        message: `Tautan aktivasi baru berhasil dikirim ulang ke ${res.user.email}!`,
      });
      setTimeout(() => setNotification(null), 4000);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : String(err));
    } finally {
      setProcessingId(null);
    }
  };

  // Handler Salin Link Aktivasi
  const handleCopyActivationUrl = (user: UserProfile) => {
    const url = typeof window !== 'undefined'
      ? `${window.location.origin}${getActivationUrl(user)}`
      : getActivationUrl(user);
    navigator.clipboard.writeText(url);
    setCopiedUserId(user.id);
    setNotification({
      type: 'success',
      message: `Tautan aktivasi untuk ${user.name} berhasil disalin!`,
    });
    setTimeout(() => {
      setCopiedUserId(null);
      setNotification(null);
    }, 2500);
  };

  // Perhitungan Metrik Admin
  const totalRevenue = transactions
    .filter((t) => t.status === 'approved')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const pendingTxs = transactions.filter((t) => t.status === 'pending');
  const pendingFeeds = feedSources.filter((f) => !f.is_verified);
  const pendingUsers = users.filter((u) => !u.is_verified && u.role !== 'admin');
  const waitingAdminApprovalUsers = pendingUsers.filter((u) => !u.admin_verified);
  const waitingEmailClickUsers = pendingUsers.filter((u) => u.admin_verified && !u.is_verified);
  const totalPendingVerification = pendingTxs.length + pendingFeeds.length + waitingAdminApprovalUsers.length;

  const displayedPendingUsers = pendingUsers.filter((u) => {
    if (pendingUserFilter === 'need_admin') return !u.admin_verified;
    if (pendingUserFilter === 'need_email') return u.admin_verified && !u.is_verified;
    return true;
  });

  const totalFarmers = users.filter((u) => u.role === 'peternak');
  const totalSuppliers = users.filter((u) => u.role === 'pemilik_pakan');
  const verifiedUsersCount = users.filter((u) => u.is_verified && u.role !== 'admin').length;

  const filteredTransactions = transactions.filter((t) => {
    if (txStatusFilter === 'all') return true;
    return t.status === txStatusFilter;
  });

  const filteredUsers = users.filter((u) => {
    if (u.role === 'admin') return false;
    if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
    if (userSearchQuery.trim()) {
      const q = userSearchQuery.toLowerCase();
      return (
        u.name.toLowerCase().includes(q) ||
        u.business_name.toLowerCase().includes(q) ||
        u.location_address.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredFeeds = feedSources.filter((f) => {
    if (feedFilter === 'all') return true;
    if (feedFilter === 'pending') return !f.is_verified;
    if (feedFilter === 'verified') return f.is_verified;
    return true;
  });

  // Navigasi Side Menu Items
  const sideMenuItems = [
    {
      group: 'OPERASIONAL & VERIFIKASI',
      items: [
        {
          id: 'verification',
          label: 'Verifikasi & Validasi',
          icon: Clock,
          badge: mounted && totalPendingVerification > 0 ? `${totalPendingVerification} Pending` : null,
          badgeColor: 'bg-amber-400 text-slate-950 animate-pulse font-bold',
        },
        {
          id: 'users',
          label: 'Kelola Pengguna',
          icon: Users,
          badge: mounted ? `${users.filter((u) => u.role !== 'admin').length} Akun` : null,
          badgeColor: 'bg-slate-800 text-slate-300',
        },
        {
          id: 'feeds',
          label: 'Titik Pakan Spasial',
          icon: Layers,
          badge: mounted
            ? pendingFeeds.length > 0
              ? `${pendingFeeds.length} Perlu Cek`
              : `${feedSources.length} Titik`
            : null,
          badgeColor:
            pendingFeeds.length > 0
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold'
              : 'bg-emerald-950 text-emerald-400 border border-emerald-500/20',
        },
        {
          id: 'locations',
          label: 'Lokasi Peta (GMaps)',
          icon: MapPin,
          badge: 'Baru',
          badgeColor: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold',
        },
      ],
    },
    {
      group: 'ANALITIK & FINANSIAL',
      items: [
        {
          id: 'overview',
          label: 'Ringkasan & Metrik',
          icon: LayoutDashboard,
          badge: null,
          badgeColor: '',
        },
        {
          id: 'reports',
          label: 'Laporan Keuangan & Audit',
          icon: FileCheck,
          badge: 'Proposal',
          badgeColor: 'bg-teal-950 text-teal-300 border border-teal-500/30',
        },
        {
          id: 'payments',
          label: 'Rekening & Gateway',
          icon: CreditCard,
          badge: null,
          badgeColor: '',
        },
      ],
    },
  ];

  if (!mounted || !isAdminAuthenticated) {
    return (
      <div className="h-screen bg-[#070d0b] flex flex-col items-center justify-center text-slate-400 text-sm gap-3">
        <div className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
        <p className="font-medium text-slate-300">Memeriksa otentikasi administrator be-ternak...</p>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#070d0b] text-slate-100 flex flex-col font-sans overflow-hidden">
      <Navbar currentRegionName="Pusat Operasional Admin" />

      {/* Mobile Menu Toggle Header (Only on small screens < lg) */}
      <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-[#0d1613] border-b border-emerald-950/80">
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 text-xs font-semibold"
        >
          {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          <span>{isMobileMenuOpen ? 'Tutup Menu' : 'Menu Admin'}</span>
        </button>

        <div className="flex items-center gap-2">
          {mounted && totalPendingVerification > 0 && (
            <span
              suppressHydrationWarning
              className="px-2 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-950 font-bold animate-pulse"
            >
              {totalPendingVerification} Pending
            </span>
          )}
          <span className="text-xs font-bold text-white">Panel Superadmin</span>
        </div>
      </div>

      {/* Main Body Split Screen: Side Menu (Left) + Content (Right) */}
      <div className="flex-1 flex flex-row overflow-hidden relative">
        {/* ================================================================= */}
        {/* SIDE MENU (SIDEBAR)                                               */}
        {/* ================================================================= */}
        <aside
          className={`
            fixed lg:sticky top-16 lg:top-0 bottom-0 left-0 z-40
            w-72 h-[calc(100vh-4rem)] bg-[#0a110e]/95 lg:bg-[#0a110e]/90 backdrop-blur-md
            border-r border-emerald-950/80 flex flex-col justify-between
            transition-transform duration-300 ease-in-out shrink-0
            ${isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'}
          `}
        >
          {/* Top Section: Admin Profile Card */}
          <div className="p-4 border-b border-emerald-950/70">
            <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-950/60 to-slate-900/60 border border-emerald-500/30 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shadow-md">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-xs font-bold text-white truncate">Administrator be-ternak</h2>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                </div>
                <p className="text-[10px] text-emerald-400 font-semibold tracking-wide">
                  Superadmin Central
                </p>
                <p className="text-[9px] text-slate-400 truncate">chusniarin12@gmail.com</p>
              </div>
            </div>
          </div>

          {/* Navigation Menu Groups */}
          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
            {sideMenuItems.map((group, gIdx) => (
              <div key={gIdx} className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3">
                  {group.group}
                </span>

                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id as AdminTab);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                          isActive
                            ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/20 border border-emerald-400/30'
                            : 'text-slate-300 hover:text-white hover:bg-slate-900/80 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <Icon
                            className={`w-4 h-4 shrink-0 transition-colors ${
                              isActive ? 'text-white' : 'text-slate-400 group-hover:text-emerald-400'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>

                        {item.badge && (
                          <span
                            suppressHydrationWarning
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${item.badgeColor}`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Quick Links Group */}
            <div className="space-y-1.5 pt-2 border-t border-emerald-950/60">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3">
                PINTASAN PLATFORM
              </span>
              <div className="space-y-1">
                <Link
                  href="/peta"
                  className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-900/60 transition-all"
                >
                  <div className="flex items-center gap-2.5">
                    <Map className="w-4 h-4 text-emerald-400" />
                    <span>Peta Interaktif Spasial</span>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                </Link>

                <Link
                  href="/dashboard/peternak"
                  className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-900/60 transition-all"
                >
                  <div className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 text-teal-400" />
                    <span>Portal Peternak</span>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                </Link>

                <Link
                  href="/dashboard/pemasok"
                  className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-900/60 transition-all"
                >
                  <div className="flex items-center gap-2.5">
                    <Store className="w-4 h-4 text-emerald-400" />
                    <span>Portal Pemilik Pakan</span>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                </Link>
              </div>
            </div>
          </div>

          {/* Sidebar Footer: System Status & Sync Button */}
          <div className="p-4 border-t border-emerald-950/70 bg-[#070d0b]/90 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Sistem Spasial:</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                PostGIS Online
              </span>
            </div>

            <button
              onClick={refreshData}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white text-xs font-semibold border border-slate-700/60 transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sinkronkan Data
            </button>
          </div>
        </aside>

        {/* Mobile Backdrop Overlay */}
        {isMobileMenuOpen && (
          <div
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
          />
        )}

        {/* ================================================================= */}
        {/* MAIN CONTENT AREA (RIGHT)                                         */}
        {/* ================================================================= */}
        <main className="flex-1 h-full overflow-y-auto px-4 sm:px-8 py-6 pb-24 lg:pb-8 space-y-6 w-full">
          {/* Toast Notification */}
          {notification && (
            <div
              className={`p-4 rounded-xl border flex items-center justify-between shadow-lg transition-all ${
                notification.type === 'success'
                  ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200'
                  : 'bg-slate-900/90 border-slate-700 text-slate-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <p className="text-xs sm:text-sm font-medium">{notification.message}</p>
              </div>
              <button
                onClick={() => setNotification(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Section Breadcrumb & Action Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-emerald-950/60">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>Admin Console</span>
                <ChevronRight className="w-3.5 h-3.5" />
                <span className="text-emerald-400 font-semibold capitalize">
                  {activeTab === 'overview'
                    ? 'Ringkasan & Metrik'
                    : activeTab === 'verification'
                    ? 'Verifikasi Pembayaran Langganan'
                    : activeTab === 'users'
                    ? 'Kelola Pengguna'
                    : activeTab === 'feeds'
                    ? 'Titik Pakan Alternatif'
                    : activeTab === 'locations'
                    ? 'Lokasi Peta (Google Maps)'
                    : activeTab === 'reports'
                    ? 'Laporan Keuangan & Audit'
                    : 'Rekening & Gateway'}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-1">
                {activeTab === 'overview' && 'Ringkasan Eksekutif & Metrik Platform'}
                {activeTab === 'verification' && 'Antrean Verifikasi Pembayaran Langganan'}
                {activeTab === 'users' && 'Direktori Pengguna (Peternak & Pemilik Pakan)'}
                {activeTab === 'feeds' && 'Pusat Validasi Titik Pakan Spasial Seluruh Indonesia'}
                {activeTab === 'locations' && 'Tambah & Kelola Lokasi Peternak, Penjual Pakan & Agen (Google Maps)'}
                {activeTab === 'reports' && 'Laporan Finansial & Dokumen Audit Proposal'}
                {activeTab === 'payments' && 'Pengaturan Rekening Penampung & Payment Gateway'}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/peta"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold border border-slate-700/60 transition-all"
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Peta
              </Link>
            </div>
          </div>

          {/* =============================================================== */}
          {/* TAB: OVERVIEW (RINGKASAN & METRIK)                              */}
          {/* =============================================================== */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 4 Big Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div
                  onClick={() => {
                    setActiveTab('verification');
                    setVerificationSubTab(
                      pendingUsers.length > 0
                        ? 'users'
                        : pendingFeeds.length > 0 && pendingTxs.length === 0
                        ? 'feeds'
                        : 'payments'
                    );
                  }}
                  className="p-5 rounded-2xl bg-[#0d1613] border border-amber-500/40 cursor-pointer hover:border-amber-400 transition-all shadow-lg shadow-amber-500/5 group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-amber-300">Menunggu Verifikasi</span>
                    <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform">
                      <Clock className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span suppressHydrationWarning className="text-3xl font-extrabold text-white">
                      {mounted ? totalPendingVerification : 0}
                    </span>
                    <span className="text-xs text-amber-400 font-semibold">Pengajuan Baru</span>
                  </div>
                  <p suppressHydrationWarning className="text-[11px] text-slate-400 mt-1">
                    {mounted
                      ? `${pendingTxs.length} Transaksi • ${pendingFeeds.length} Titik Pakan • ${pendingUsers.length} Akun`
                      : 'Memuat antrean verifikasi...'}
                  </p>
                </div>

                <div
                  onClick={() => setActiveTab('reports')}
                  className="p-5 rounded-2xl bg-[#0d1613] border border-emerald-500/40 cursor-pointer hover:border-emerald-400 transition-all shadow-lg shadow-emerald-500/5 group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-300">Total Omset Langganan</span>
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                      <Coins className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-xs text-emerald-400 font-bold">Rp</span>
                    <span className="text-3xl font-extrabold text-white">
                      {totalRevenue.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Tervalidasi mutasi perbankan/QRIS
                  </p>
                </div>

                <div
                  onClick={() => setActiveTab('users')}
                  className="p-5 rounded-2xl bg-[#0d1613] border border-emerald-950/80 cursor-pointer hover:border-emerald-500/40 transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300">Peternak Unggas</span>
                    <div className="w-8 h-8 rounded-lg bg-teal-500/20 flex items-center justify-center text-teal-400 group-hover:scale-110 transition-transform">
                      <Users className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-white">
                      {totalFarmers.length}
                    </span>
                    <span className="text-xs text-emerald-400 font-semibold">
                      ({totalFarmers.filter((f) => f.is_verified).length} Aktif)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Layer, Broiler, Joper, Bebek, Puyuh
                  </p>
                </div>

                <div
                  onClick={() => setActiveTab('users')}
                  className="p-5 rounded-2xl bg-[#0d1613] border border-emerald-950/80 cursor-pointer hover:border-emerald-500/40 transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300">Pemilik Pakan Alternatif</span>
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                      <Store className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-white">
                      {totalSuppliers.length}
                    </span>
                    <span className="text-xs text-emerald-400 font-semibold">
                      ({totalSuppliers.filter((s) => s.is_verified).length} Terverifikasi)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Pemasok dedak, ampas tahu, BSF
                  </p>
                </div>
              </div>

              {/* Quick Action Pending Transactions */}
              {pendingTxs.length > 0 && (
                <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-950/30 via-[#0d1613] to-slate-900/40 border border-amber-500/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
                      Perlu Tindakan Cepat: {pendingTxs.length} Pembayaran Langganan Menunggu Verifikasi
                    </h3>
                    <button
                      onClick={() => setActiveTab('verification')}
                      className="text-xs text-amber-300 hover:text-amber-200 font-semibold flex items-center gap-1"
                    >
                      Buka Semua <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {pendingTxs.slice(0, 2).map((tx) => (
                      <div
                        key={tx.id}
                        className="p-3.5 rounded-xl bg-slate-900/80 border border-amber-500/30 flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white">
                              {tx.business_name}
                            </span>
                            <span className="text-[10px] text-amber-300 font-mono">
                              ({tx.user_role === 'peternak' ? 'Peternak' : 'Pemasok'})
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400">
                            {tx.plan_name} • Rp {Number(tx.amount).toLocaleString('id-ID')}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleVerify(tx.id, true)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                          >
                            Setujui
                          </button>
                          <button
                            onClick={() => handleVerify(tx.id, false)}
                            className="px-2 py-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 text-rose-300 text-[11px]"
                          >
                            Tolak
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Action Pending Feed Submissions */}
              {pendingFeeds.length > 0 && (
                <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-[#0d1613] to-teal-950/30 border border-emerald-500/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Layers className="w-4 h-4 text-emerald-400 animate-pulse" />
                      Pengajuan Titik Pakan Baru: {pendingFeeds.length} Bahan Pakan Menunggu Verifikasi Admin
                    </h3>
                    <button
                      onClick={() => {
                        setActiveTab('verification');
                        setVerificationSubTab('feeds');
                      }}
                      className="text-xs text-emerald-300 hover:text-emerald-200 font-semibold flex items-center gap-1"
                    >
                      Buka Antrean Pakan <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {pendingFeeds.slice(0, 2).map((feed) => (
                      <div
                        key={feed.id}
                        className="p-3.5 rounded-xl bg-slate-900/80 border border-emerald-500/30 flex items-center justify-between"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white truncate">
                              {feed.name}
                            </span>
                            <span className="text-[10px] text-emerald-400 font-mono shrink-0">
                              (Rp {feed.estimated_price_per_kg.toLocaleString('id-ID')}/kg)
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">
                            {feed.supplier_name || feed.contact_info} • {feed.category}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleVerifyFeed(feed.id, true)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                          >
                            Setujui
                          </button>
                          <button
                            onClick={() => handleVerifyFeed(feed.id, false)}
                            className="px-2 py-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 text-rose-300 text-[11px]"
                          >
                            Tolak
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Action Pending User Registrations */}
              {pendingUsers.length > 0 && (
                <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-950/40 via-[#0d1613] to-emerald-950/30 border border-blue-500/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Users className="w-4 h-4 text-blue-400 animate-pulse" />
                      Pendaftaran Akun Baru: {pendingUsers.length} Pengguna (Peternak & Pemilik Pakan) Menunggu Verifikasi
                    </h3>
                    <button
                      onClick={() => {
                        setActiveTab('verification');
                        setVerificationSubTab('users');
                      }}
                      className="text-xs text-blue-300 hover:text-blue-200 font-semibold flex items-center gap-1"
                    >
                      Buka Antrean Pengguna <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {pendingUsers.slice(0, 2).map((u) => (
                      <div
                        key={u.id}
                        className="p-3.5 rounded-xl bg-slate-900/80 border border-blue-500/30 flex items-center justify-between"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white truncate">
                              {u.business_name}
                            </span>
                            <span className="text-[10px] text-blue-300 font-mono shrink-0">
                              ({u.role === 'peternak' ? 'Peternak' : 'Pemilik Pakan'})
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">
                            {u.name} • {u.email}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleVerifyUser(u.id, true)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                          >
                            Setujui
                          </button>
                          <button
                            onClick={() => handleVerifyUser(u.id, false)}
                            className="px-2 py-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 text-rose-300 text-[11px]"
                          >
                            Tolak
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB: VERIFICATION (ANTREAN VERIFIKASI PEMBAYARAN & PAKAN)       */}
          {/* =============================================================== */}
          {activeTab === 'verification' && (
            <div className="space-y-4">
              {/* Sub-tab Navigation: Pembayaran Langganan vs Pengajuan Pakan vs Verifikasi User */}
              <div className="flex items-center gap-2 border-b border-emerald-950/80 pb-3 overflow-x-auto no-scrollbar sm:flex-wrap">
                <button
                  onClick={() => setVerificationSubTab('payments')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    verificationSubTab === 'payments'
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 border border-emerald-400/40'
                      : 'bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>1. Pembayaran Langganan</span>
                  {mounted && pendingTxs.length > 0 && (
                    <span
                      suppressHydrationWarning
                      className="px-2 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-950 font-extrabold animate-pulse"
                    >
                      {pendingTxs.length}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setVerificationSubTab('feeds')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    verificationSubTab === 'feeds'
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 border border-emerald-400/40'
                      : 'bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>2. Pengajuan Titik Pakan Baru</span>
                  {mounted && pendingFeeds.length > 0 && (
                    <span
                      suppressHydrationWarning
                      className="px-2 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-950 font-extrabold animate-pulse"
                    >
                      {pendingFeeds.length} Baru
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setVerificationSubTab('users')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    verificationSubTab === 'users'
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 border border-emerald-400/40'
                      : 'bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>3. Verifikasi Akun Pengguna</span>
                  {mounted && pendingUsers.length > 0 && (
                    <span
                      suppressHydrationWarning
                      className="px-2 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-950 font-extrabold animate-pulse"
                    >
                      {pendingUsers.length} Baru
                    </span>
                  )}
                </button>
              </div>

              {/* KONTEN SUB-TAB 1: PEMBAYARAN BIAYA LANGGANAN */}
              {verificationSubTab === 'payments' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0d1613] p-4 rounded-xl border border-emerald-950/60">
                    <div>
                      <h2 className="text-base font-bold text-white flex items-center gap-2">
                        <span>Daftar Transaksi Biaya Langganan</span>
                        <span className="text-xs text-slate-400 font-normal">
                          (Peternak & Pemilik Pakan)
                        </span>
                      </h2>
                      <p className="text-xs text-slate-400">
                        Verifikasi bukti transfer untuk mengaktifkan akun dan memberikan badge centang hijau resmi
                      </p>
                    </div>

                    {/* Filter Status Transaksi */}
                    <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-lg border border-slate-800 text-xs">
                      {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                        <button
                          key={st}
                          onClick={() => setTxStatusFilter(st)}
                          className={`px-2.5 py-1 rounded-md capitalize font-medium transition-all ${
                            txStatusFilter === st
                              ? 'bg-emerald-600 text-white font-semibold'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {st === 'all'
                            ? 'Semua'
                            : st === 'pending'
                            ? 'Menunggu'
                            : st === 'approved'
                            ? 'Disetujui'
                            : 'Ditolak'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredTransactions.length === 0 ? (
                    <div className="p-12 text-center rounded-2xl bg-[#0d1613] border border-slate-800">
                      <CheckCircle2 className="w-12 h-12 text-emerald-400/60 mx-auto mb-3" />
                      <h3 className="text-base font-semibold text-white">Tidak ada transaksi ditemukan</h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Semua permohonan biaya langganan telah diproses atau belum ada data baru.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {filteredTransactions.map((tx) => (
                        <div
                          key={tx.id}
                          className={`p-5 rounded-2xl border transition-all ${
                            tx.status === 'pending'
                              ? 'bg-gradient-to-r from-[#0d1613] to-amber-950/20 border-amber-500/40 shadow-lg shadow-amber-500/5'
                              : tx.status === 'approved'
                              ? 'bg-[#0d1613] border-emerald-950/80 hover:border-emerald-500/30'
                              : 'bg-[#0d1613] border-rose-950/80 opacity-75'
                          }`}
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            {/* Left: User & Business Info */}
                            <div className="space-y-2">
                              <div className="flex items-center flex-wrap gap-2">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                                    tx.user_role === 'peternak'
                                      ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  }`}
                                >
                                  {tx.user_role === 'peternak' ? '👨‍🌾 Peternak' : '🌾 Pemilik Pakan'}
                                </span>

                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                    tx.status === 'pending'
                                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse'
                                      : tx.status === 'approved'
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                  }`}
                                >
                                  {tx.status === 'pending'
                                    ? '⏳ Menunggu Verifikasi'
                                    : tx.status === 'approved'
                                    ? '✓ Terverifikasi & Aktif'
                                    : '✕ Ditolak'}
                                </span>

                                <span className="text-xs text-slate-400">
                                  Ref: <code className="text-emerald-400 font-mono">{tx.payment_ref}</code>
                                </span>
                              </div>

                              <div>
                                <h3 className="text-base font-bold text-white flex items-center gap-2">
                                  <span>{tx.business_name}</span>
                                  <span className="text-xs font-normal text-slate-400">
                                    (a.n. {tx.user_name})
                                  </span>
                                </h3>
                                <p className="text-xs text-emerald-400 font-semibold mt-0.5">
                                  Paket: {tx.plan_name}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
                                <div className="flex items-center gap-1.5">
                                  <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                                  <span>
                                    Metode:{' '}
                                    <strong className="text-slate-200 uppercase">
                                      {tx.payment_method.replace('bank_transfer_', 'BANK ')}
                                    </strong>
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                                  <span>
                                    Tanggal:{' '}
                                    {new Date(tx.created_at).toLocaleDateString('id-ID', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                </div>
                              </div>

                              {tx.notes && (
                                <p className="text-xs italic text-slate-400 bg-slate-900/60 px-3 py-1.5 rounded-lg border border-slate-800">
                                  Catatan: {tx.notes}
                                </p>
                              )}
                            </div>

                            {/* Right: Amount & Action Buttons */}
                            <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-800">
                              <div className="text-left lg:text-right">
                                <span className="text-[11px] text-slate-400 block">Biaya Langganan:</span>
                                <span className="text-lg sm:text-xl font-extrabold text-white">
                                  Rp {Number(tx.amount).toLocaleString('id-ID')}
                                </span>
                              </div>

                              {tx.status === 'pending' ? (
                                <div className="flex items-center gap-2">
                                  <button
                                    disabled={processingId === tx.id}
                                    onClick={() => handleVerify(tx.id, true)}
                                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 flex items-center gap-1.5 transition-all disabled:opacity-50"
                                  >
                                    <Check className="w-4 h-4" />
                                    Verifikasi & Aktifkan
                                  </button>
                                  <button
                                    disabled={processingId === tx.id}
                                    onClick={() => handleVerify(tx.id, false)}
                                    className="px-3 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/60 text-xs font-semibold flex items-center gap-1 transition-all disabled:opacity-50"
                                  >
                                    <X className="w-4 h-4" />
                                    Tolak
                                  </button>
                                </div>
                              ) : (
                                <div className="text-xs text-slate-400 text-right">
                                  Diverifikasi oleh: <br />
                                  <strong className="text-slate-300">{tx.verified_by || 'Admin'}</strong>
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

              {/* KONTEN SUB-TAB 2: PENGAJUAN TITIK BAHAN PAKAN BARU */}
              {verificationSubTab === 'feeds' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0d1613] p-4 rounded-xl border border-emerald-950/60">
                    <div>
                      <h2 className="text-base font-bold text-white flex items-center gap-2">
                        <span>Verifikasi Pengajuan Titik Bahan Pakan</span>
                        <span className="text-xs text-amber-300 font-semibold">
                          ({pendingFeeds.length} Menunggu)
                        </span>
                      </h2>
                      <p className="text-xs text-slate-400">
                        Setujui pengajuan pakan dari pemilik pakan agar titik muncul dengan centang hijau resmi di peta interaktif peternak
                      </p>
                    </div>

                    {/* Filter Status Pakan */}
                    <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-lg border border-slate-800 text-xs">
                      {(['all', 'pending', 'verified'] as const).map((st) => (
                        <button
                          key={st}
                          onClick={() => setFeedFilter(st)}
                          className={`px-2.5 py-1 rounded-md capitalize font-medium transition-all ${
                            feedFilter === st
                              ? 'bg-emerald-600 text-white font-semibold'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {st === 'all'
                            ? `Semua (${feedSources.length})`
                            : st === 'pending'
                            ? `Menunggu (${pendingFeeds.length})`
                            : `Terverifikasi (${feedSources.filter((f) => f.is_verified).length})`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredFeeds.length === 0 ? (
                    <div className="p-12 text-center rounded-2xl bg-[#0d1613] border border-slate-800">
                      <CheckCircle2 className="w-12 h-12 text-emerald-400/60 mx-auto mb-3" />
                      <h3 className="text-base font-semibold text-white">Tidak ada pengajuan bahan pakan</h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Semua pengajuan pakan alternatif telah diverifikasi atau tidak sesuai filter.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {filteredFeeds.map((feed) => (
                        <div
                          key={feed.id}
                          className={`p-5 rounded-2xl border transition-all ${
                            !feed.is_verified
                              ? 'bg-gradient-to-r from-[#0d1613] to-amber-950/20 border-amber-500/40 shadow-lg shadow-amber-500/5'
                              : 'bg-[#0d1613] border-emerald-950/80 hover:border-emerald-500/30'
                          }`}
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            {/* Left: Feed & Supplier Info */}
                            <div className="space-y-2">
                              <div className="flex items-center flex-wrap gap-2">
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-800 text-slate-300">
                                  {feed.category}
                                </span>

                                {!feed.is_verified ? (
                                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5" />
                                    ⏳ Menunggu Verifikasi Admin
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    ✓ Terverifikasi & Aktif di Peta
                                  </span>
                                )}

                                <span className="text-xs text-slate-400 font-mono">
                                  ID: {feed.id}
                                </span>
                              </div>

                              <div>
                                <h3 className="text-base font-bold text-white flex items-center gap-2">
                                  <span>{feed.name}</span>
                                </h3>
                                <p className="text-xs text-slate-300 mt-0.5">
                                  {feed.feed_material}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
                                <div className="flex items-center gap-1.5">
                                  <Store className="w-3.5 h-3.5 text-emerald-400" />
                                  <span>
                                    Pemasok:{' '}
                                    <strong className="text-slate-200">
                                      {feed.supplier_name || 'Pemilik Pakan'}
                                    </strong>
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                                  <span>Kontak: {feed.contact_info}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <MapPin className="w-3.5 h-3.5 text-teal-400" />
                                  <span>
                                    Koordinat: [{feed.lat.toFixed(4)}, {feed.lng.toFixed(4)}]
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                                  <span>
                                    Diajukan:{' '}
                                    {feed.created_at
                                      ? new Date(feed.created_at).toLocaleDateString('id-ID', {
                                          day: 'numeric',
                                          month: 'short',
                                          year: 'numeric',
                                        })
                                      : 'Baru Saja'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Right: Price, Stock & Action Buttons */}
                            <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-800">
                              <div className="text-left lg:text-right">
                                <span className="text-[11px] text-slate-400 block">
                                  Harga & Ketersediaan:
                                </span>
                                <span className="text-lg sm:text-xl font-extrabold text-emerald-400">
                                  Rp {feed.estimated_price_per_kg.toLocaleString('id-ID')}{' '}
                                  <span className="text-xs text-slate-400 font-normal">/ kg</span>
                                </span>
                                <p className="text-[11px] text-slate-300">
                                  Stok: <strong>{feed.stock_ton || 0} Ton</strong> ({feed.availability_status})
                                </p>
                              </div>

                              {!feed.is_verified ? (
                                <div className="flex items-center gap-2">
                                  <button
                                    disabled={processingId === feed.id}
                                    onClick={() => handleVerifyFeed(feed.id, true)}
                                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 flex items-center gap-1.5 transition-all disabled:opacity-50"
                                  >
                                    <Check className="w-4 h-4" />
                                    Verifikasi & Aktifkan di Peta
                                  </button>
                                  <button
                                    disabled={processingId === feed.id}
                                    onClick={() => handleVerifyFeed(feed.id, false)}
                                    className="px-3 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/60 text-xs font-semibold flex items-center gap-1 transition-all disabled:opacity-50"
                                  >
                                    <X className="w-4 h-4" />
                                    Tolak
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Centang Hijau Aktif
                                  </span>
                                  <button
                                    disabled={processingId === feed.id}
                                    onClick={() => handleToggleFeed(feed.id)}
                                    className="px-2.5 py-1.5 rounded-lg bg-rose-950/40 text-rose-300 border border-rose-800/40 hover:bg-rose-900/60 text-xs transition-all"
                                  >
                                    Cabut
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

              {/* KONTEN SUB-TAB 3: VERIFIKASI PENDAFTARAN PENGGUNA BARU */}
              {verificationSubTab === 'users' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0d1613] p-4 rounded-xl border border-emerald-950/60">
                    <div>
                      <h2 className="text-base font-bold text-white flex items-center gap-2">
                        <span>Antrean Verifikasi Pendaftaran Pengguna Baru</span>
                        {mounted && (
                          <span className="text-xs text-amber-300 font-semibold">
                            ({pendingUsers.length} Antrean)
                          </span>
                        )}
                      </h2>
                      <p className="text-xs text-slate-400">
                        Pendaftar baru belum bisa langsung aktif. Setelah disetujui admin, tautan aktivasi akan dikirimkan ke email pendaftar untuk diaktivasi.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-400">Filter Antrean:</span>
                      <div className="flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
                        <button
                          onClick={() => setPendingUserFilter('all')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                            pendingUserFilter === 'all'
                              ? 'bg-emerald-600 text-white shadow-md'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Semua ({pendingUsers.length})
                        </button>
                        <button
                          onClick={() => setPendingUserFilter('need_admin')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                            pendingUserFilter === 'need_admin'
                              ? 'bg-amber-600 text-white shadow-md'
                              : 'text-slate-400 hover:text-amber-300'
                          }`}
                        >
                          Perlu Verif Admin ({waitingAdminApprovalUsers.length})
                        </button>
                        <button
                          onClick={() => setPendingUserFilter('need_email')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                            pendingUserFilter === 'need_email'
                              ? 'bg-cyan-600 text-white shadow-md'
                              : 'text-slate-400 hover:text-cyan-300'
                          }`}
                        >
                          Menunggu Klik Email ({waitingEmailClickUsers.length})
                        </button>
                      </div>
                    </div>
                  </div>

                  {displayedPendingUsers.length === 0 ? (
                    <div className="p-12 text-center rounded-2xl bg-[#0d1613] border border-slate-800">
                      <CheckCircle2 className="w-12 h-12 text-emerald-400/60 mx-auto mb-3" />
                      <h3 className="text-base font-semibold text-white">
                        {pendingUserFilter === 'need_admin'
                          ? 'Tidak Ada Pendaftaran yang Menunggu Verifikasi Admin'
                          : pendingUserFilter === 'need_email'
                          ? 'Tidak Ada Akun yang Sedang Menunggu Klik Link Email'
                          : 'Semua Pendaftaran Akun Telah Diverifikasi & Diaktivasi'}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                        Semua akun baru yang mendaftar via email akan otomatis masuk ke sini untuk divalidasi dan dikirimi link aktivasi.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {displayedPendingUsers.map((u) => {
                        const isApprovedByAdmin = Boolean(u.admin_verified);
                        const activationUrl = getActivationUrl(u);

                        return (
                          <div
                            key={u.id}
                            className={`p-5 rounded-2xl border transition-all ${
                              isApprovedByAdmin
                                ? 'bg-gradient-to-r from-[#0d1613] to-cyan-950/20 border-cyan-500/40 shadow-lg shadow-cyan-500/5'
                                : 'bg-gradient-to-r from-[#0d1613] to-amber-950/20 border-amber-500/40 shadow-lg shadow-amber-500/5'
                            }`}
                          >
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                              {/* User details */}
                              <div className="space-y-2">
                                <div className="flex items-center flex-wrap gap-2">
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                      u.role === 'peternak'
                                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                        : 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                                    }`}
                                  >
                                    {u.role === 'peternak' ? 'Peternak Unggas' : 'Pemilik Pakan Alternatif'}
                                  </span>

                                  {isApprovedByAdmin ? (
                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 flex items-center gap-1.5">
                                      <Mail className="w-3.5 h-3.5" />
                                      Menunggu Klik Link Email (Tautan Terkirim)
                                    </span>
                                  ) : (
                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse flex items-center gap-1">
                                      <Clock className="w-3.5 h-3.5" />
                                      Menunggu Verifikasi Admin
                                    </span>
                                  )}

                                  <span className="text-xs text-slate-400 font-mono">
                                    ID: {u.id}
                                  </span>
                                </div>

                                <div>
                                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                                    <span>{u.business_name}</span>
                                  </h3>
                                  <p className="text-xs text-slate-300 mt-0.5">
                                    Penanggung Jawab / Pemilik: <strong className="text-white">{u.name}</strong>
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
                                  <div className="flex items-center gap-1.5">
                                    <Mail className="w-3.5 h-3.5 text-emerald-400" />
                                    <span className="text-slate-200">{u.email}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                                    <span>{u.phone}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <MapPin className="w-3.5 h-3.5 text-teal-400" />
                                    <span className="max-w-xs truncate">{u.location_address}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                                    <span>
                                      Terdaftar:{' '}
                                      {u.created_at
                                        ? new Date(u.created_at).toLocaleDateString('id-ID', {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric',
                                          })
                                        : 'Baru Saja'}
                                    </span>
                                  </div>
                                </div>

                                {/* Specific Metrics */}
                                <div className="pt-1 text-xs">
                                  {u.role === 'peternak' ? (
                                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-950/40 border border-emerald-900/60 text-emerald-300">
                                      <span>Kapasitas Kandang: <strong>{u.poultry_capacity?.toLocaleString('id-ID') || 0} Ekor</strong></span>
                                      <span>•</span>
                                      <span>Komoditas: <strong>{u.livestock_types?.join(', ') || 'Ayam Petelur'}</strong></span>
                                    </div>
                                  ) : (
                                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-teal-950/40 border border-teal-900/60 text-teal-300">
                                      <span>Kapasitas Suplai: <strong>{u.supply_capacity_ton_month || 0} Ton / Bulan</strong></span>
                                      <span>•</span>
                                      <span>Bahan Pakan: <strong>{u.feed_materials?.join(', ') || 'Dedak & Limbah Agro'}</strong></span>
                                    </div>
                                  )}
                                </div>

                                {/* Info Status Aktivasi Email */}
                                {isApprovedByAdmin && (
                                  <div className="mt-2 p-3 rounded-xl bg-cyan-950/40 border border-cyan-800/40 text-xs text-cyan-300 space-y-1">
                                    <div className="flex items-center gap-2">
                                      <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                                      <span className="font-semibold">Admin telah memverifikasi pendaftaran ini.</span>
                                    </div>
                                    <p className="text-slate-300 text-[11px] leading-relaxed">
                                      Email notifikasi & link aktivasi telah dikirim ke <strong className="text-cyan-200">{u.email}</strong>. Akun belum aktif sampai tautan aktivasi diklik oleh pendaftar.
                                    </p>
                                  </div>
                                )}
                              </div>

                              {/* Action Buttons */}
                              <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2.5 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-800 shrink-0">
                                {!isApprovedByAdmin ? (
                                  <div className="flex items-center gap-2">
                                    <button
                                      disabled={processingId === u.id}
                                      onClick={() => handleVerifyUser(u.id, true)}
                                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
                                    >
                                      <Send className="w-4 h-4" />
                                      Verifikasi & Kirim Link Email
                                    </button>
                                    <button
                                      disabled={processingId === u.id}
                                      onClick={() => handleVerifyUser(u.id, false)}
                                      className="px-3.5 py-2.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/60 text-xs font-semibold flex items-center gap-1 transition-all disabled:opacity-50 cursor-pointer"
                                    >
                                      <X className="w-4 h-4" />
                                      Tolak
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      onClick={() => handleCopyActivationUrl(u)}
                                      className="px-3 py-2 rounded-xl bg-cyan-950/60 hover:bg-cyan-900 text-cyan-300 border border-cyan-700/50 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                                    >
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>{copiedUserId === u.id ? 'Tersalin!' : 'Salin Link'}</span>
                                    </button>
                                    <Link
                                      href={activationUrl}
                                      target="_blank"
                                      className="px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1 shadow-md shadow-cyan-500/20 transition-all"
                                    >
                                      <span>Buka Link</span>
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    </Link>
                                    <button
                                      disabled={processingId === u.id}
                                      onClick={() => handleResendUserActivation(u.id)}
                                      className="px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs font-medium flex items-center gap-1 transition-all cursor-pointer"
                                      title="Kirim ulang email aktivasi"
                                    >
                                      <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                                      <span>Kirim Ulang</span>
                                    </button>
                                    <button
                                      disabled={processingId === u.id}
                                      onClick={() => handleVerifyUser(u.id, false)}
                                      className="px-2.5 py-2 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 border border-rose-900/60 text-xs font-medium flex items-center gap-1 transition-all cursor-pointer"
                                      title="Batalkan persetujuan verifikasi"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                      <span>Batal</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB: USERS (KELOLA PENGGUNA)                                     */}
          {/* =============================================================== */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0d1613] p-4 rounded-xl border border-emerald-950/60">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Daftar Pengguna Platform be-ternak</span>
                    <span className="text-xs text-emerald-400 font-semibold">
                      ({verifiedUsersCount} Terverifikasi)
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Pantau status verifikasi, kapasitas ternak, stok bahan pakan, dan kelola masa aktif
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Search Bar */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Cari nama atau usaha..."
                      value={userSearchQuery}
                      onChange={(e) => setUserSearchQuery(e.target.value)}
                      className="bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 w-48"
                    />
                  </div>

                  {/* Filter Role */}
                  <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-lg border border-slate-800 text-xs">
                    {(['all', 'peternak', 'pemilik_pakan'] as const).map((r) => (
                      <button
                        key={r}
                        onClick={() => setUserRoleFilter(r)}
                        className={`px-3 py-1 rounded-md font-medium capitalize transition-all ${
                          userRoleFilter === r
                            ? 'bg-emerald-600 text-white font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {r === 'all' ? 'Semua' : r === 'peternak' ? 'Peternak' : 'Pemilik Pakan'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredUsers.map((user) => (
                  <div
                    key={user.id}
                    className="p-5 rounded-2xl bg-[#0d1613] border border-emerald-950/70 hover:border-emerald-500/30 transition-all space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              user.role === 'peternak'
                                ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            }`}
                          >
                            {user.role === 'peternak' ? '👨‍🌾 Peternak Unggas' : '🌾 Pemilik Pakan Alternatif'}
                          </span>
                          {user.is_verified ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              Terverifikasi & Aktif
                            </span>
                          ) : user.admin_verified ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              Menunggu Klik Email
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Menunggu Verif Admin
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-bold text-white mt-1.5">{user.business_name}</h3>
                        <p className="text-xs text-slate-300 font-medium">Pemilik: {user.name}</p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {user.is_verified ? (
                          <button
                            onClick={() => handleToggleUser(user.id)}
                            title="Klik untuk ubah status verifikasi manual"
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all bg-rose-950/40 text-rose-300 border-rose-800/40 hover:bg-rose-900/60 cursor-pointer"
                          >
                            Cabut Verifikasi
                          </button>
                        ) : user.admin_verified ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleCopyActivationUrl(user)}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border bg-cyan-950/50 text-cyan-300 border-cyan-500/40 hover:bg-cyan-900/60 flex items-center gap-1 cursor-pointer"
                              title="Salin link aktivasi email pendaftar"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>{copiedUserId === user.id ? 'Tersalin' : 'Salin'}</span>
                            </button>
                            <Link
                              href={getActivationUrl(user)}
                              target="_blank"
                              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border bg-emerald-950/40 text-emerald-300 border-emerald-500/40 hover:bg-emerald-900/60 flex items-center gap-1"
                              title="Buka link aktivasi"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                            <button
                              onClick={() => handleVerifyUser(user.id, false)}
                              className="px-2 py-1.5 rounded-lg text-xs font-semibold border bg-rose-950/40 text-rose-400 border-rose-900/50 hover:bg-rose-900/60 cursor-pointer"
                              title="Batalkan persetujuan admin"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleVerifyUser(user.id, true)}
                            title="Setujui pendaftaran dan kirim link email"
                            className="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/30 flex items-center gap-1 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Verif & Kirim</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="text-xs text-slate-400 space-y-1 pt-2 border-t border-slate-800/80">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{user.location_address}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{user.phone} ({user.email})</span>
                      </div>
                      {user.role === 'peternak' && user.poultry_capacity && (
                        <div className="flex items-center gap-2 text-emerald-400">
                          <Users className="w-3.5 h-3.5 shrink-0" />
                          <span>Kapasitas Ternak: {user.poultry_capacity.toLocaleString('id-ID')} Ekor</span>
                        </div>
                      )}
                      {user.role === 'pemilik_pakan' && user.supply_capacity_ton_month && (
                        <div className="flex items-center gap-2 text-emerald-400">
                          <Store className="w-3.5 h-3.5 shrink-0" />
                          <span>Kapasitas Suplai: {user.supply_capacity_ton_month} Ton / Bulan</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] bg-slate-900/60 px-3 py-2 rounded-xl border border-slate-800">
                      <div>
                        <span className="text-slate-400">Status Langganan: </span>
                        <strong className="text-white capitalize">
                          {user.subscription_status.replace('_', ' ')}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Masa Aktif: </span>
                        <strong className="text-emerald-400">
                          {user.subscription_expires_at
                            ? new Date(user.subscription_expires_at).toLocaleDateString('id-ID')
                            : 'Free Tier'}
                        </strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB: FEEDS (TITIK PAKAN SPASIAL)                                */}
          {/* =============================================================== */}
          {activeTab === 'feeds' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0d1613] p-4 rounded-xl border border-emerald-950/60">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <Layers className="w-5 h-5 text-emerald-400" />
                    <span>Database Titik Pakan Alternatif di Peta</span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Kelola dan verifikasi titik bahan baku pakan alternatif spasial di seluruh Indonesia
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Filter Status Pakan */}
                  <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-lg border border-slate-800 text-xs">
                    {(['all', 'pending', 'verified'] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => setFeedFilter(st)}
                        className={`px-3 py-1 rounded-md font-medium capitalize transition-all ${
                          feedFilter === st
                            ? 'bg-emerald-600 text-white font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {st === 'all'
                          ? `Semua (${feedSources.length})`
                          : st === 'pending'
                          ? `Perlu Verif (${pendingFeeds.length})`
                          : `Terverifikasi (${feedSources.filter((f) => f.is_verified).length})`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {filteredFeeds.length === 0 ? (
                <div className="p-12 text-center rounded-2xl bg-[#0d1613] border border-slate-800">
                  <CheckCircle2 className="w-12 h-12 text-emerald-400/60 mx-auto mb-3" />
                  <h3 className="text-base font-semibold text-white">Tidak ada titik pakan sesuai filter</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Coba ganti filter status di atas untuk melihat data pakan lainnya.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredFeeds.map((feed) => (
                    <div
                      key={feed.id}
                      className={`p-4 rounded-2xl bg-[#0d1613] border transition-all flex flex-col justify-between space-y-3 ${
                        !feed.is_verified
                          ? 'border-amber-500/50 shadow-md shadow-amber-500/5'
                          : 'border-emerald-950/80 hover:border-emerald-500/30'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                            {feed.category}
                          </span>
                          {feed.is_verified ? (
                            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              Terverifikasi
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded-full border border-amber-500/30 flex items-center gap-1 animate-pulse">
                              <Clock className="w-3 h-3" />
                              Menunggu Verifikasi
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm font-bold text-white line-clamp-1">{feed.name}</h3>
                        <p className="text-xs text-slate-400 line-clamp-2">{feed.feed_material}</p>

                        <div className="pt-1 text-[11px] text-slate-400 space-y-0.5">
                          <p className="truncate">
                            Pemasok: <strong className="text-slate-200">{feed.supplier_name || 'Pemilik Pakan'}</strong>
                          </p>
                          <p className="truncate">
                            Kontak: <span className="text-slate-300">{feed.contact_info}</span>
                          </p>
                          <p>
                            Stok: <strong className="text-slate-200">{feed.stock_ton || 0} Ton</strong> ({feed.availability_status})
                          </p>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">Harga per kg:</span>
                          <strong className="text-emerald-400 font-extrabold">
                            Rp {feed.estimated_price_per_kg.toLocaleString('id-ID')}
                          </strong>
                        </div>

                        {!feed.is_verified ? (
                          <div className="flex items-center gap-1.5 pt-1">
                            <button
                              disabled={processingId === feed.id}
                              onClick={() => handleVerifyFeed(feed.id, true)}
                              className="flex-1 py-1.5 px-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/30 flex items-center justify-center gap-1 transition-all cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Verifikasi
                            </button>
                            <button
                              disabled={processingId === feed.id}
                              onClick={() => handleVerifyFeed(feed.id, false)}
                              className="py-1.5 px-2.5 rounded-xl text-xs font-semibold bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/60 flex items-center justify-center gap-1 transition-all cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              Tolak
                            </button>
                            <button
                              disabled={processingId === feed.id}
                              onClick={() => handleDeleteFeed(feed.id)}
                              title="Hapus titik pakan dari Supabase & peta"
                              className="p-1.5 rounded-xl text-xs font-semibold border border-slate-700 bg-slate-800/60 text-slate-400 hover:text-rose-400 hover:border-rose-800/60 transition-all cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleToggleFeed(feed.id)}
                              className="flex-1 py-1.5 rounded-xl text-xs font-semibold border border-rose-800/40 bg-rose-950/40 text-rose-300 hover:bg-rose-900/60 transition-all"
                            >
                              Batalkan Centang Hijau
                            </button>
                            <button
                              onClick={() => handleDeleteFeed(feed.id)}
                              title="Hapus titik pakan dari peta"
                              className="p-1.5 rounded-xl text-xs font-semibold border border-slate-700 bg-slate-800/60 text-slate-400 hover:text-rose-400 hover:border-rose-800/60 transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB: LOCATIONS (TAMBAH LOKASI VIA COPY-PASTE GOOGLE MAPS)        */}
          {/* =============================================================== */}
          {activeTab === 'locations' && <AdminMapLocationsPanel />}

          {/* =============================================================== */}
          {/* TAB: REPORTS (LAPORAN KEUANGAN & AUDIT)                          */}
          {/* =============================================================== */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-[#0d1613] border border-emerald-950/70 space-y-4">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Coins className="w-5 h-5 text-emerald-400" />
                  Ringkasan Finansial Ekosistem Langganan be-ternak
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Platform be-ternak menerapkan model bisnis berlangganan (*subscription-based SaaS*) untuk dua segmen pengguna:
                  peternak unggas mandiri (akses formulasi nutrisi AI & peta radius) dan pemasok bahan pakan alternatif (badge verifikasi resmi & promosi prioritas).
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-800">
                  <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-xs text-slate-400 block">Total Omset Terkumpul</span>
                    <span className="text-xl font-extrabold text-emerald-400 mt-1 block">
                      Rp {totalRevenue.toLocaleString('id-ID')}
                    </span>
                    <span className="text-[11px] text-slate-400">100% tervalidasi perbankan/QRIS</span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-xs text-slate-400 block">Rata-rata Nilai Transaksi (ARPU)</span>
                    <span className="text-xl font-extrabold text-white mt-1 block">
                      Rp {(totalRevenue / (transactions.filter((t) => t.status === 'approved').length || 1)).toLocaleString('id-ID')}
                    </span>
                    <span className="text-[11px] text-slate-400">Per akun mitra per 30 hari</span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-xs text-slate-400 block">Tingkat Retensi Mitra</span>
                    <span className="text-xl font-extrabold text-teal-400 mt-1 block">
                      94.2%
                    </span>
                    <span className="text-[11px] text-slate-400">Efisiensi pakan memicu repeat order</span>
                  </div>
                </div>
              </div>

              {/* Proposal / Investor Note */}
              <div className="p-5 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 text-xs text-slate-300 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                  <Sparkles className="w-4 h-4" />
                  Catatan Penting untuk Komite Proposal / Hibah
                </div>
                <p>
                  Sistem verifikasi berbayar ini memecahkan dua masalah sekaligus:
                  <strong> (1) Validitas Data:</strong> Pemasok bersedia diverifikasi karena badge resmi meningkatkan penjualan limbah mereka secara riil;
                  <strong> (2) Keberlanjutan Proyek:</strong> Pendapatan biaya langganan menutup biaya operasional server GIS, API token AI Gemini, dan gaji surveyor lapangan secara berkesinambungan.
                </p>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB: PAYMENTS (REKENING & GATEWAY - EDITABLE BY ADMIN)          */}
          {/* =============================================================== */}
          {activeTab === 'payments' && (
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-[#0d1613] border border-emerald-950/70 space-y-5">
                {/* Header & Edit Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-emerald-950/80 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                      <CreditCard className="w-5 h-5 text-emerald-400" />
                      Rekening Operasional &amp; Settlement be-ternak
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      Semua transaksi biaya langganan dari Peternak dan Pemilik Pakan disalurkan ke rekening bank &amp; QRIS resmi berikut:
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isEditingPayments ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentDraft(JSON.parse(JSON.stringify(paymentSettings)));
                          setIsEditingPayments(true);
                        }}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit No. Rekening &amp; QRIS</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentDraft(JSON.parse(JSON.stringify(DEFAULT_PAYMENT_SETTINGS)));
                          }}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold transition-all cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Default</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentDraft(paymentSettings);
                            setIsEditingPayments(false);
                          }}
                          className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold transition-all cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={isSavingPaymentSettings}
                          onClick={async () => {
                            setIsSavingPaymentSettings(true);
                            try {
                              const savedLocal = savePaymentSettingsToStorage(paymentDraft);
                              let savedData = savedLocal;
                              const res = await fetch('/api/payment-settings', {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify(savedLocal),
                              });
                              if (res.ok) {
                                const json = await res.json();
                                if (json.success && json.data) {
                                  savedData = savePaymentSettingsToStorage(json.data);
                                }
                              }
                              setPaymentSettings(savedData);
                              setPaymentDraft(savedData);
                              setIsEditingPayments(false);
                              setNotification({
                                type: 'success',
                                message: 'Pengaturan Nomor Rekening & QRIS berhasil diperbarui dan langsung aktif di seluruh portal pengguna!',
                              });
                              setTimeout(() => setNotification(null), 4000);
                            } catch {
                              setNotification({
                                type: 'info',
                                message: 'Pengaturan rekening & QRIS tersimpan secara lokal.',
                              });
                              setIsEditingPayments(false);
                            } finally {
                              setIsSavingPaymentSettings(false);
                            }
                          }}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-extrabold shadow-lg shadow-emerald-500/25 transition-all cursor-pointer disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{isSavingPaymentSettings ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* VIEW MODE */}
                {!isEditingPayments ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    {paymentSettings.bankAccounts.map((acc, idx) => (
                      <div
                        key={acc.id || idx}
                        className={`p-4 rounded-xl bg-slate-900/80 border space-y-2 relative ${
                          acc.isActive
                            ? 'border-slate-800'
                            : 'border-rose-900/40 opacity-60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-emerald-400 uppercase">
                            {acc.label}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                              acc.isActive
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            }`}
                          >
                            {acc.isActive ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold text-white">{acc.bankName}</h3>
                        <p className="text-sm font-mono text-slate-200">
                          No. Rek: <strong>{acc.accountNumber}</strong>
                        </p>
                        <p className="text-xs text-slate-400">
                          Atas Nama: <strong>{acc.accountHolder}</strong>
                        </p>
                      </div>
                    ))}

                    {/* QRIS Card (View Mode) */}
                    <div
                      className={`p-4 rounded-xl bg-slate-900/80 border space-y-3 ${
                        paymentSettings.qris.isActive
                          ? 'border-amber-500/30'
                          : 'border-rose-900/40 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-amber-400 uppercase">
                          {paymentSettings.qris.label}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                            paymentSettings.qris.isActive
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                          }`}
                        >
                          {paymentSettings.qris.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                          <h3 className="text-base font-extrabold text-white">
                            {paymentSettings.qris.title}
                          </h3>
                          <p className="text-sm font-mono text-slate-200">
                            NMID: <strong>{paymentSettings.qris.nmid}</strong>
                          </p>
                          <p className="text-xs text-slate-400">
                            Merchant: <strong>{paymentSettings.qris.merchantName}</strong>
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {paymentSettings.qris.supportedApps}
                          </p>
                        </div>

                        {paymentSettings.qris.qrisImageUrl ? (
                          <div className="w-24 h-24 rounded-xl bg-white p-1.5 border border-amber-400/50 shrink-0 overflow-hidden shadow-md">
                            <img
                              src={paymentSettings.qris.qrisImageUrl}
                              alt="QRIS be-ternak"
                              className="w-full h-full object-contain"
                            />
                          </div>
                        ) : (
                          <div className="w-20 h-20 rounded-xl bg-slate-950 border border-dashed border-slate-700 flex flex-col items-center justify-center text-slate-500 shrink-0 text-[10px] text-center p-1">
                            <QrCode className="w-6 h-6 text-amber-400/70 mb-1" />
                            <span>Belum ada gambar</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* EDIT MODE */
                  <div className="space-y-6 pt-1">
                    {/* Bagian 1: Daftar Rekening Bank */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                          1. Edit Rekening Transfer Bank ({paymentDraft.bankAccounts.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const newAcc: BankAccountConfig = {
                              id: `bank-${Date.now()}`,
                              label: `Rekening Tambahan`,
                              bankName: 'Bank Baru',
                              accountNumber: '',
                              accountHolder: 'PT be-ternak Agritech Indonesia',
                              isActive: true,
                            };
                            setPaymentDraft((prev) => ({
                              ...prev,
                              bankAccounts: [...prev.bankAccounts, newAcc],
                            }));
                          }}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambah Rekening Bank</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {paymentDraft.bankAccounts.map((acc, index) => (
                          <div
                            key={acc.id || index}
                            className="p-4 rounded-xl bg-slate-900/90 border border-emerald-800/60 space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={acc.isActive}
                                  onChange={(e) => {
                                    const updated = [...paymentDraft.bankAccounts];
                                    updated[index] = { ...acc, isActive: e.target.checked };
                                    setPaymentDraft({ ...paymentDraft, bankAccounts: updated });
                                  }}
                                  className="accent-emerald-500 w-4 h-4"
                                />
                                <span>Rekening Aktif</span>
                              </label>

                              {paymentDraft.bankAccounts.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = paymentDraft.bankAccounts.filter((_, i) => i !== index);
                                    setPaymentDraft({ ...paymentDraft, bankAccounts: updated });
                                  }}
                                  className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/50 cursor-pointer"
                                  title="Hapus Rekening"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                  Label Rekening
                                </label>
                                <input
                                  type="text"
                                  value={acc.label}
                                  onChange={(e) => {
                                    const updated = [...paymentDraft.bankAccounts];
                                    updated[index] = { ...acc, label: e.target.value };
                                    setPaymentDraft({ ...paymentDraft, bankAccounts: updated });
                                  }}
                                  placeholder="Contoh: Rekening Utama (BCA)"
                                  className="w-full px-3 py-2 rounded-lg bg-[#07110d] border border-emerald-900/80 text-xs text-white focus:outline-none focus:border-emerald-500"
                                />
                              </div>

                              <div>
                                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                  Nama Bank
                                </label>
                                <input
                                  type="text"
                                  value={acc.bankName}
                                  onChange={(e) => {
                                    const updated = [...paymentDraft.bankAccounts];
                                    updated[index] = { ...acc, bankName: e.target.value };
                                    setPaymentDraft({ ...paymentDraft, bankAccounts: updated });
                                  }}
                                  placeholder="Contoh: Bank Central Asia (BCA)"
                                  className="w-full px-3 py-2 rounded-lg bg-[#07110d] border border-emerald-900/80 text-xs text-white focus:outline-none focus:border-emerald-500"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                Nomor Rekening
                              </label>
                              <input
                                type="text"
                                value={acc.accountNumber}
                                onChange={(e) => {
                                  const updated = [...paymentDraft.bankAccounts];
                                  updated[index] = { ...acc, accountNumber: e.target.value };
                                  setPaymentDraft({ ...paymentDraft, bankAccounts: updated });
                                }}
                                placeholder="Contoh: 8820-123-999"
                                className="w-full px-3 py-2 rounded-lg bg-[#07110d] border border-emerald-900/80 text-xs font-mono text-emerald-300 font-bold focus:outline-none focus:border-emerald-500"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                Atas Nama Pemilik Rekening
                              </label>
                              <input
                                type="text"
                                value={acc.accountHolder}
                                onChange={(e) => {
                                  const updated = [...paymentDraft.bankAccounts];
                                  updated[index] = { ...acc, accountHolder: e.target.value };
                                  setPaymentDraft({ ...paymentDraft, bankAccounts: updated });
                                }}
                                placeholder="Contoh: PT be-ternak Agritech Indonesia"
                                className="w-full px-3 py-2 rounded-lg bg-[#07110d] border border-emerald-900/80 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bagian 2: Edit Pengaturan QRIS & Upload Gambar QRIS */}
                    <div className="p-4 sm:p-5 rounded-xl bg-amber-950/15 border border-amber-500/40 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                          <QrCode className="w-4 h-4" />
                          2. Edit Pengaturan QRIS &amp; Upload Kode QR
                        </span>
                        <label className="inline-flex items-center gap-2 text-xs font-bold text-amber-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={paymentDraft.qris.isActive}
                            onChange={(e) =>
                              setPaymentDraft({
                                ...paymentDraft,
                                qris: { ...paymentDraft.qris, isActive: e.target.checked },
                              })
                            }
                            className="accent-amber-500 w-4 h-4"
                          />
                          <span>Aktifkan Pembayaran QRIS</span>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                        <div className="md:col-span-8 space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                Label QRIS
                              </label>
                              <input
                                type="text"
                                value={paymentDraft.qris.label}
                                onChange={(e) =>
                                  setPaymentDraft({
                                    ...paymentDraft,
                                    qris: { ...paymentDraft.qris, label: e.target.value },
                                  })
                                }
                                className="w-full px-3 py-2 rounded-lg bg-[#07110d] border border-amber-900/70 text-xs text-white focus:outline-none focus:border-amber-500"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                Judul QRIS
                              </label>
                              <input
                                type="text"
                                value={paymentDraft.qris.title}
                                onChange={(e) =>
                                  setPaymentDraft({
                                    ...paymentDraft,
                                    qris: { ...paymentDraft.qris, title: e.target.value },
                                  })
                                }
                                className="w-full px-3 py-2 rounded-lg bg-[#07110d] border border-amber-900/70 text-xs text-white focus:outline-none focus:border-amber-500"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                Nomor NMID QRIS
                              </label>
                              <input
                                type="text"
                                value={paymentDraft.qris.nmid}
                                onChange={(e) =>
                                  setPaymentDraft({
                                    ...paymentDraft,
                                    qris: { ...paymentDraft.qris, nmid: e.target.value },
                                  })
                                }
                                placeholder="ID1020268899120"
                                className="w-full px-3 py-2 rounded-lg bg-[#07110d] border border-amber-900/70 text-xs font-mono text-amber-300 font-bold focus:outline-none focus:border-amber-500"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                Nama Merchant QRIS
                              </label>
                              <input
                                type="text"
                                value={paymentDraft.qris.merchantName}
                                onChange={(e) =>
                                  setPaymentDraft({
                                    ...paymentDraft,
                                    qris: { ...paymentDraft.qris, merchantName: e.target.value },
                                  })
                                }
                                className="w-full px-3 py-2 rounded-lg bg-[#07110d] border border-amber-900/70 text-xs text-white focus:outline-none focus:border-amber-500"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                              Keterangan E-Wallet / Aplikasi Pendukung
                            </label>
                            <input
                              type="text"
                              value={paymentDraft.qris.supportedApps}
                              onChange={(e) =>
                                setPaymentDraft({
                                  ...paymentDraft,
                                  qris: { ...paymentDraft.qris, supportedApps: e.target.value },
                                })
                              }
                              className="w-full px-3 py-2 rounded-lg bg-[#07110d] border border-amber-900/70 text-xs text-white focus:outline-none focus:border-amber-500"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                              URL Gambar QRIS (opsional jika tidak upload file)
                            </label>
                            <input
                              type="text"
                              value={paymentDraft.qris.qrisImageUrl}
                              onChange={(e) =>
                                setPaymentDraft({
                                  ...paymentDraft,
                                  qris: { ...paymentDraft.qris, qrisImageUrl: e.target.value },
                                })
                              }
                              placeholder="https://... atau upload file QRIS di samping"
                              className="w-full px-3 py-2 rounded-lg bg-[#07110d] border border-amber-900/70 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                            />
                          </div>
                        </div>

                        {/* Upload & Preview Gambar QRIS */}
                        <div className="md:col-span-4 flex flex-col items-center gap-3 p-4 rounded-xl bg-[#07110d] border border-amber-900/60">
                          {paymentDraft.qris.qrisImageUrl ? (
                            <div className="w-36 h-36 rounded-xl bg-white p-2 border border-amber-400/60 overflow-hidden shadow-lg">
                              <img
                                src={paymentDraft.qris.qrisImageUrl}
                                alt="Preview QRIS"
                                className="w-full h-full object-contain"
                              />
                            </div>
                          ) : (
                            <div className="w-36 h-36 rounded-xl bg-slate-950 border border-dashed border-amber-800/70 flex flex-col items-center justify-center text-slate-400 text-center p-3 gap-1.5">
                              <QrCode className="w-10 h-10 text-amber-400/70" />
                              <span className="text-[11px]">Upload Gambar QRIS (PNG/JPG)</span>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                            <label className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer transition-all">
                              <Upload className="w-3.5 h-3.5" />
                              <span>Upload QRIS</span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const reader = new FileReader();
                                  reader.onload = () => {
                                    if (typeof reader.result === 'string') {
                                      setPaymentDraft((prev) => ({
                                        ...prev,
                                        qris: { ...prev.qris, qrisImageUrl: reader.result as string },
                                      }));
                                    }
                                  };
                                  reader.readAsDataURL(file);
                                }}
                              />
                            </label>

                            {paymentDraft.qris.qrisImageUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPaymentDraft((prev) => ({
                                    ...prev,
                                    qris: { ...prev.qris, qrisImageUrl: '' },
                                  }))
                                }
                                className="px-2.5 py-2 rounded-lg bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-800/60 text-xs font-semibold cursor-pointer"
                                title="Hapus Gambar QRIS"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modal Simulasi Email Aktivasi Dikirim */}
      {activationModalData && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0C1511] border border-cyan-500/50 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl relative text-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#1E352B]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-400 flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Email Aktivasi Dikirim!</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                      Langkah 2 Selesai
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Pendaftaran telah disetujui. Tautan aktivasi akun telah dibuat.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActivationModalData(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Penerima Email:</span>
                <span className="font-bold text-cyan-300 font-mono">{activationModalData.user.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Nama Pendaftar:</span>
                <span className="font-semibold text-white">{activationModalData.user.name} ({activationModalData.user.business_name})</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Status Akun:</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Menunggu Aktivasi Email
                </span>
              </div>

              {/* Status Pengiriman Email Nyata */}
              <div className="pt-2 border-t border-slate-800/80">
                <span className="text-slate-400 block mb-1 font-semibold">Status Pengiriman Email:</span>
                {emailDispatchStatus.status === 'sending' ? (
                  <div className="p-2 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-300 text-[11px] flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Sedang mengirimkan email aktivasi ke {activationModalData.user.email}...</span>
                  </div>
                ) : emailDispatchStatus.status === 'sent' ? (
                  <div className="p-2 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-[11px] flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{emailDispatchStatus.message}</span>
                  </div>
                ) : emailDispatchStatus.status === 'not_configured' ? (
                  <div className="p-2 rounded-xl bg-amber-950/30 border border-amber-500/30 text-amber-200 text-[11px] space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-amber-300">
                      <span>⚠️ Kredensial SMTP Belum Diisi di .env.local</span>
                    </div>
                    <p className="text-[10px] text-slate-300">
                      Isi <strong>SMTP_USER</strong> dan <strong>SMTP_PASS</strong> (Gmail App Password) di <code className="bg-slate-950 px-1 py-0.5 rounded">.env.local</code> agar email otomatis masuk ke inbox. Anda juga dapat langsung mengaktifkan via tombol di bawah.
                    </p>
                  </div>
                ) : emailDispatchStatus.status === 'error' ? (
                  <div className="p-2 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-[11px]">
                    {emailDispatchStatus.message}
                  </div>
                ) : null}
              </div>

              <div className="pt-2 border-t border-slate-800/80">
                <span className="text-slate-400 block mb-1.5 font-semibold">Tautan Aktivasi Resmi:</span>
                <div className="p-2.5 rounded-xl bg-slate-950 font-mono text-[11px] text-cyan-200 break-all select-all border border-slate-800">
                  {typeof window !== 'undefined' ? `${window.location.origin}${activationModalData.activationUrl}` : activationModalData.activationUrl}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-900/50 text-[11px] text-cyan-300 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <span>
                Akun pendaftar akan resmi aktif setelah tautan aktivasi di atas diklik. Anda dapat menyalin tautan, membukanya langsung, atau menekan tombol <strong>Aktifkan Langsung</strong> di bawah.
              </span>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <button
                  onClick={() => {
                    const url = typeof window !== 'undefined'
                      ? `${window.location.origin}${activationModalData.activationUrl}`
                      : activationModalData.activationUrl;
                    navigator.clipboard.writeText(url);
                    setNotification({
                      type: 'success',
                      message: 'Tautan aktivasi berhasil disalin ke clipboard!',
                    });
                    setTimeout(() => setNotification(null), 3000);
                  }}
                  className="w-full sm:flex-1 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <Copy className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Salin Link</span>
                </button>

                <Link
                  href={activationModalData.activationUrl}
                  target="_blank"
                  className="w-full sm:flex-1 py-2.5 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 shadow-lg shadow-cyan-500/20 transition-all"
                >
                  <span>Buka Link (Aktivasi)</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Tombol Bypass: Admin Aktifkan Langsung */}
              <button
                onClick={() => {
                  const updated = toggleUserVerification(activationModalData.user.id);
                  setUsers([...loadUsersFromStorage()]);
                  setActivationModalData(null);

                  // Sinkronkan ke cloud database Supabase
                  fetch('/api/users', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updated),
                  }).catch((e) => console.warn('Gagal sync ke /api/users:', e));

                  setNotification({
                    type: 'success',
                    message: `Akun "${updated.name}" (${updated.business_name}) berhasil diaktifkan langsung!`,
                  });
                  setTimeout(() => setNotification(null), 4000);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-md shadow-emerald-600/30 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Aktifkan Akun Sekarang (Langsung Jadi Tanpa Tunggu Email)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
