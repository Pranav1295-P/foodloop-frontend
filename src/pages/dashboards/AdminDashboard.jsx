import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import API from '../../services/api';
import { BarChart2, FileText, HeartHandshake, Inbox, MapPin, Package, RefreshCw, Search, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react';
import { StatusBadge, StatCard, EmptyState, ErrorAlert, SuccessNote } from '../../components/StatusBadge';
import SplitBar from '../../components/charts/SplitBar.jsx';
import Reveal from '../../components/motion/Reveal.jsx';
import Field from '../../components/ui/Field.jsx';
import Modal from '../../components/ui/Modal.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import Select from '../../components/ui/Select.jsx';
import { RowSkeletons, Skeleton } from '../../components/ui/Skeleton.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import { confirm, toast } from '../../lib/feedback';
import { formatDate } from '../../utils/format';

const TABS = [
  { id: 'overview', label: 'System Overview', icon: BarChart2 },
  { id: 'users', label: 'Manage Users', icon: Users },
  { id: 'listings', label: 'Food Listings', icon: Package },
  { id: 'requests', label: 'Food Requests', icon: FileText }
];

const USER_ACTION_NOTES = {
  suspend: 'They lose access until an administrator reactivates the account.',
  deactivate: 'The account is switched off until an administrator reactivates it.',
  reactivate: 'They can sign in again straight away.'
};

const ROLE_FILTERS = [
  { value: '', label: 'All Roles' },
  { value: 'DONOR', label: 'Donors' },
  { value: 'RECEIVER', label: 'Receivers' },
  { value: 'ADMIN', label: 'Admins' }
];
const USER_STATUS_FILTERS = [
  { value: '', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'DEACTIVATED', label: 'Deactivated' }
];
const LISTING_STATUS_FILTERS = [
  { value: '', label: 'All Statuses' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'PARTIALLY_RESERVED', label: 'Partially reserved' },
  { value: 'RESERVED', label: 'Reserved' },
  { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'EXPIRED', label: 'Expired' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'REJECTED', label: 'Rejected' }
];
const REQUEST_STATUS_FILTERS = [
  { value: '', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'COMPLETED', label: 'Completed' }
];
const ROLE_OPTIONS = [
  { value: 'RECEIVER', label: 'Receiver (NGO)' },
  { value: 'DONOR', label: 'Donor (Provider)' }
];
const ACCOUNT_OPTIONS = {
  DONOR: [
    { value: 'RESTAURANT', label: 'Restaurant' },
    { value: 'HOTEL', label: 'Hotel' },
    { value: 'SUPERMARKET', label: 'Supermarket' },
    { value: 'INDIVIDUAL', label: 'Individual' }
  ],
  RECEIVER: [
    { value: 'NGO', label: 'NGO' },
    { value: 'INDIVIDUAL', label: 'Individual' }
  ]
};

function FilterBar({ placeholder, search, onSearch, onFilter, children }) {
  return (
    <div className="glass relative z-10 flex flex-wrap items-center gap-3 p-3">
      <div className="group relative min-w-0 flex-1 basis-64">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[1.1rem] -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
        <input type="text" aria-label={placeholder} placeholder={placeholder} value={search} onChange={onSearch} className="control !pl-11" />
      </div>
      {children}
      <button type="button" onClick={onFilter} className="btn btn-primary max-sm:w-full">Filter</button>
    </div>
  );
}

// Rows stay on screen (dimmed) while a filter reloads, so the page never jumps.
function TableShell({ loading, hasRows, empty, children }) {
  return (
    <div className="card overflow-hidden">
      {loading && <motion.div aria-hidden="true" className="absolute inset-x-0 top-0 z-[1] h-0.5 origin-left" style={{ background: 'var(--heat)' }} initial={{ scaleX: 0 }} animate={{ scaleX: 0.9 }} transition={{ duration: 1.2, ease: 'easeOut' }} />}
      {loading && !hasRows ? <RowSkeletons count={6} /> : hasRows ? (
        <div className={`overflow-x-auto transition-opacity duration-300 ${loading ? 'opacity-50' : ''}`}>{children}</div>
      ) : (
        <div className="p-5"><EmptyState icon={Inbox} title={empty} text="Try adjusting your search or filters." /></div>
      )}
    </div>
  );
}

const Place = ({ text, fallback }) => text
  ? <span className="flex items-start gap-2"><MapPin className="mt-1 size-4 shrink-0 text-primary" /><span>{text}</span></span>
  : <span className="text-muted-foreground">{fallback}</span>;

function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'users' | 'listings' | 'requests'
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });

  // --- OVERVIEW STATS ---
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState('');
  const [refreshStatsCounter, setRefreshStatsCounter] = useState(0);

  // --- USERS STATE ---
  const [usersList, setUsersList] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [userFilters, setUserFilters] = useState({ search: '', role: '', status: '' });
  const [usersPage, setUsersPage] = useState(1);
  const [usersPagination, setUsersPagination] = useState({ totalPages: 1, totalUsers: 0 });
  const [userActionId, setUserActionId] = useState(null);
  const [refreshUsersCounter, setRefreshUsersCounter] = useState(0);

  // Create User Modal
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUserData, setNewUserData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'RECEIVER',
    account_type: 'INDIVIDUAL'
  });
  const [createUserLoading, setCreateUserLoading] = useState(false);
  const [createUserMsg, setCreateUserMsg] = useState({ type: '', text: '' });

  // --- FOOD LISTINGS STATE ---
  const [listings, setListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(false);
  const [listingsError, setListingsError] = useState('');
  const [listingFilters, setListingFilters] = useState({ search: '', status: 'PENDING_APPROVAL' });
  const [listingsPage, setListingsPage] = useState(1);
  const [listingsPagination, setListingsPagination] = useState({ totalPages: 1, total: 0 });
  const [listingActionId, setListingActionId] = useState(null);
  const [refreshListingsCounter, setRefreshListingsCounter] = useState(0);

  // --- FOOD REQUESTS STATE ---
  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestsError, setRequestsError] = useState('');
  const [requestFilters, setRequestFilters] = useState({ search: '', status: '' });
  const [requestsPage, setRequestsPage] = useState(1);
  const [requestsPagination, setRequestsPagination] = useState({ totalPages: 1, total: 0 });
  const [requestActionId, setRequestActionId] = useState(null);
  const [refreshRequestsCounter, setRefreshRequestsCounter] = useState(0);

  // 1. Fetch Stats Effect
  useEffect(() => {
    if (activeTab !== 'overview') return;
    let ignore = false;

    const load = async () => {
      setLoadingStats(true);
      setStatsError('');
      try {
        const res = await API.get('/admin/dashboard/stats');
        if (!ignore) setStats(res.data);
      } catch (err) {
        if (!ignore) setStatsError(err.response?.data?.message || 'Failed to load stats');
      } finally {
        if (!ignore) setLoadingStats(false);
      }
    };

    load();
    return () => {
      ignore = true;
    };
  }, [activeTab, refreshStatsCounter]);

  // 2. Fetch Users Effect
  useEffect(() => {
    if (activeTab !== 'users') return;
    let ignore = false;

    const load = async () => {
      setLoadingUsers(true);
      setUsersError('');
      try {
        const params = new URLSearchParams({ page: usersPage, limit: 10 });
        if (userFilters.search) params.append('search', userFilters.search);
        if (userFilters.role) params.append('role', userFilters.role);
        if (userFilters.status) params.append('status', userFilters.status);

        const res = await API.get(`/admin/users?${params.toString()}`);
        if (!ignore) {
          setUsersList(res.data.users || []);
          setUsersPagination({
            totalPages: res.data.pagination?.totalPages || 1,
            totalUsers: res.data.pagination?.totalUsers || 0
          });
        }
      } catch (err) {
        if (!ignore) setUsersError(err.response?.data?.message || 'Failed to load users');
      } finally {
        if (!ignore) setLoadingUsers(false);
      }
    };

    load();
    return () => {
      ignore = true;
    };
  }, [activeTab, usersPage, userFilters, refreshUsersCounter]);

  // 3. Fetch Food Listings Effect
  useEffect(() => {
    if (activeTab !== 'listings') return;
    let ignore = false;

    const load = async () => {
      setLoadingListings(true);
      setListingsError('');
      try {
        const params = new URLSearchParams({ page: listingsPage, limit: 10 });
        if (listingFilters.search) params.append('search', listingFilters.search);
        if (listingFilters.status) params.append('status', listingFilters.status);

        const res = await API.get(`/admin/food-listings?${params.toString()}`);
        if (!ignore) {
          setListings(res.data.listings || []);
          setListingsPagination({
            totalPages: res.data.pagination?.totalPages || 1,
            total: res.data.pagination?.total || 0
          });
        }
      } catch (err) {
        if (!ignore) setListingsError(err.response?.data?.message || 'Failed to load food listings');
      } finally {
        if (!ignore) setLoadingListings(false);
      }
    };

    load();
    return () => {
      ignore = true;
    };
  }, [activeTab, listingsPage, listingFilters, refreshListingsCounter]);

  // 4. Fetch Food Requests Effect
  useEffect(() => {
    if (activeTab !== 'requests') return;
    let ignore = false;

    const load = async () => {
      setLoadingRequests(true);
      setRequestsError('');
      try {
        const params = new URLSearchParams({ page: requestsPage, limit: 10 });
        if (requestFilters.search) params.append('search', requestFilters.search);
        if (requestFilters.status) params.append('status', requestFilters.status);

        const res = await API.get(`/admin/food-requests?${params.toString()}`);
        if (!ignore) {
          setRequests(res.data.requests || []);
          setRequestsPagination({
            totalPages: res.data.pagination?.totalPages || 1,
            total: res.data.pagination?.totalRequests || 0
          });
        }
      } catch (err) {
        if (!ignore) setRequestsError(err.response?.data?.message || 'Failed to load food requests');
      } finally {
        if (!ignore) setLoadingRequests(false);
      }
    };

    load();
    return () => {
      ignore = true;
    };
  }, [activeTab, requestsPage, requestFilters, refreshRequestsCounter]);

  const handleUserStatusAction = async (userId, action) => {
    if (!(await confirm({ title: `Are you sure you want to ${action} this user?`, text: USER_ACTION_NOTES[action], confirmLabel: `Yes, ${action}`, tone: action === 'reactivate' ? 'primary' : 'danger' }))) return;
    setUserActionId(userId);
    try {
      await API.patch(`/admin/users/${userId}/${action}`);
      setRefreshUsersCounter((c) => c + 1);
      toast.success(`User ${action}${action.endsWith('e') ? 'd' : 'ed'}`);
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} user`);
    } finally {
      setUserActionId(null);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreateUserMsg({ type: '', text: '' });
    setCreateUserLoading(true);

    try {
      const res = await API.post('/admin/users', newUserData);
      setCreateUserMsg({
        type: 'success',
        text: res.data.message || 'User created successfully!'
      });
      setTimeout(() => {
        setShowCreateUserModal(false);
        setNewUserData({
          name: '',
          email: '',
          password: '',
          phone: '',
          role: 'RECEIVER',
          account_type: 'INDIVIDUAL'
        });
        setUsersPage(1);
        setRefreshUsersCounter((c) => c + 1);
      }, 1200);
    } catch (err) {
      setCreateUserMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to create user'
      });
    } finally {
      setCreateUserLoading(false);
    }
  };

  const handleListingAction = async (listingId, action) => {
    if (action === 'delete') {
      if (!(await confirm({ title: 'Are you sure you want to delete this listing permanently?', text: 'It disappears for providers and receivers. This cannot be undone.', confirmLabel: 'Yes, delete', tone: 'danger' }))) return;
      setListingActionId(listingId);
      try {
        await API.delete(`/admin/food-listings/${listingId}`);
        setRefreshListingsCounter((c) => c + 1);
        toast.success('Listing deleted');
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to delete listing');
      } finally {
        setListingActionId(null);
      }
      return;
    }

    setListingActionId(listingId);
    try {
      await API.patch(`/admin/food-listings/${listingId}/${action}`);
      setRefreshListingsCounter((c) => c + 1);
      toast.success(`Listing ${action === 'approve' ? 'approved' : 'rejected'}`);
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} listing`);
    } finally {
      setListingActionId(null);
    }
  };

  const handleRequestAction = async (requestId, action) => {
    setRequestActionId(requestId);
    try {
      await API.patch(`/admin/food-requests/${requestId}/${action}`);
      setRefreshRequestsCounter((c) => c + 1);
      toast.success(`Request ${action === 'approve' ? 'approved' : 'rejected'}`);
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} request`);
    } finally {
      setRequestActionId(null);
    }
  };

  const userStats = (stats && (stats.users || stats.userStats)) || {};
  const foodStats = (stats && (stats.food || stats.foodStats)) || {};
  const requestStats = (stats && (stats.requests || stats.requestStats)) || {};
  const donationStats = (stats && (stats.donations || stats.donationStats)) || {};

  // --- presentation only from here down
  const n = (v) => Number(v) || 0;
  const reserved = n(foodStats.partiallyReserved) + n(foodStats.reservedFood);
  const otherFood = Math.max(0, n(foodStats.totalFoodListings) - n(foodStats.availableFood) - reserved - n(foodStats.completedFood));
  const otherRequests = Math.max(0, n(requestStats.totalRequests) - n(requestStats.pendingRequests) - n(requestStats.completedRequests));

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-32 sm:px-6 sm:pt-36">
      <PageHeader icon={ShieldCheck} eyebrow="Admin Control Panel" title={`Hi, ${user?.name || 'Administrator'}`} text="Watch the platform, approve listings, and keep every handoff moving." />

      <Tabs label="Admin sections" items={TABS} value={activeTab} onChange={setActiveTab} className="mt-9" />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={activeTab} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }} className="mt-8 space-y-5">
          {activeTab === 'overview' && (
            <>
              <div className="flex items-center justify-between gap-4">
                <h2 className="heading text-2xl sm:text-3xl">Platform Analytics</h2>
                <button type="button" onClick={() => setRefreshStatsCounter((c) => c + 1)} disabled={loadingStats} className="btn btn-secondary btn-sm"><RefreshCw className={loadingStats ? 'animate-spin' : ''} /><span>Refresh</span></button>
              </div>
              <ErrorAlert message={statsError} />
              {!stats && loadingStats && (
                <div role="status" aria-label="Loading" className="space-y-5">
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-40 !rounded-[1.75rem]" />)}</div>
                  <div className="grid gap-5 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-64 !rounded-[1.75rem]" />)}</div>
                </div>
              )}
              {stats && (
                <>
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <Reveal><StatCard feature label="Pending Review" value={requestStats.pendingRequests || 0} icon={Inbox} subtext="food requests" /></Reveal>
                    <Reveal delay={0.06}><StatCard label="Total Users" value={userStats.totalUsers || 0} icon={Users} /></Reveal>
                    <Reveal delay={0.12}><StatCard label="Total Listings" value={foodStats.totalFoodListings || 0} icon={Package} /></Reveal>
                    <Reveal delay={0.18}><StatCard label="Rescued Units" value={donationStats.totalQuantityDonated || 0} icon={HeartHandshake} /></Reveal>
                  </div>
                  <div className="grid gap-5 lg:grid-cols-3">
                    <Reveal className="grid"><SplitBar title="Users" total={n(userStats.totalUsers)} totalLabel="total" segments={[
                      { label: 'Donors', value: n(userStats.totalDonors), color: 'var(--chart-1)' },
                      { label: 'Receivers', value: n(userStats.totalReceivers), color: 'var(--chart-2)' },
                      { label: 'Admins', value: n(userStats.totalAdmins), color: 'var(--chart-3)' }
                    ]} /></Reveal>
                    <Reveal delay={0.08} className="grid"><SplitBar title="Food Listings" total={n(foodStats.totalFoodListings)} totalLabel="total" segments={[
                      { label: 'Available', value: n(foodStats.availableFood), color: 'var(--chart-1)' },
                      { label: 'Reserved', value: reserved, color: 'var(--chart-2)' },
                      { label: 'Completed', value: n(foodStats.completedFood), color: 'var(--chart-3)' },
                      { label: 'Other', value: otherFood, color: 'var(--input)' }
                    ]} /></Reveal>
                    <Reveal delay={0.16} className="grid"><SplitBar title="Requests" total={n(requestStats.totalRequests)} totalLabel="total" segments={[
                      { label: 'Fulfilled', value: n(requestStats.completedRequests), color: 'var(--chart-1)' },
                      { label: 'Pending', value: n(requestStats.pendingRequests), color: 'var(--chart-2)' },
                      { label: 'Other', value: otherRequests, color: 'var(--input)' }
                    ]} /></Reveal>
                  </div>
                </>
              )}
            </>
          )}

          {activeTab === 'users' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="heading text-2xl sm:text-3xl">User Management</h2>
                <button type="button" onClick={() => setShowCreateUserModal(true)} className="btn btn-primary"><UserPlus /><span>Add User</span></button>
              </div>
              <FilterBar
                placeholder="Search by name, email, phone..."
                search={userFilters.search}
                onSearch={(e) => setUserFilters((p) => ({ ...p, search: e.target.value }))}
                onFilter={() => {
                  setUsersPage(1);
                  setRefreshUsersCounter((c) => c + 1);
                }}
              >
                <Select label="Role" className="sm:!w-44" value={userFilters.role} onChange={(e) => setUserFilters((p) => ({ ...p, role: e.target.value }))} options={ROLE_FILTERS} />
                <Select label="Status" className="sm:!w-44" value={userFilters.status} onChange={(e) => setUserFilters((p) => ({ ...p, status: e.target.value }))} options={USER_STATUS_FILTERS} />
              </FilterBar>
              <ErrorAlert message={usersError} />
              <TableShell loading={loadingUsers} hasRows={usersList.length > 0} empty="No users found">
                <table className="table">
                  <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th className="min-w-56">Address</th><th>Status</th><th className="!text-right">Actions</th></tr></thead>
                  <tbody>
                    {usersList.map((u) => (
                      <tr key={u.user_id}>
                        <td className="tnum text-sm text-muted-foreground">#{u.user_id}</td>
                        <td className="font-semibold">{u.name}</td>
                        <td className="text-muted-foreground">{u.email}</td>
                        <td><span className="badge bg-secondary text-secondary-foreground">{u.role}</span></td>
                        <td className="min-w-56 text-sm"><Place text={u.address} fallback="Not set" /></td>
                        <td><StatusBadge status={u.account_status} /></td>
                        <td className="whitespace-nowrap text-right">
                          {Number(u.user_id) === Number(user?.user_id) ? (
                            <span className="text-sm text-muted-foreground">Current account</span>
                          ) : u.account_status === 'ACTIVE' ? (
                            <span className="inline-flex gap-2">
                              <button type="button" onClick={() => handleUserStatusAction(u.user_id, 'suspend')} disabled={userActionId === u.user_id} className="btn btn-warning-soft btn-sm">Suspend</button>
                              <button type="button" onClick={() => handleUserStatusAction(u.user_id, 'deactivate')} disabled={userActionId === u.user_id} className="btn btn-danger-soft btn-sm">Deactivate</button>
                            </span>
                          ) : (
                            <button type="button" onClick={() => handleUserStatusAction(u.user_id, 'reactivate')} disabled={userActionId === u.user_id} className="btn btn-soft btn-sm">Reactivate</button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableShell>
              <Pagination page={usersPage} totalPages={usersPagination.totalPages} onPage={setUsersPage} summary={`Total ${usersPagination.totalUsers} users • Page ${usersPage} of ${usersPagination.totalPages}`} />
            </>
          )}

          {activeTab === 'listings' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="heading text-2xl sm:text-3xl">Food Listings Administration</h2>
                <button
                  type="button"
                  onClick={() => {
                    setListingsPage(1);
                    setRefreshListingsCounter((c) => c + 1);
                  }}
                  className="btn btn-secondary btn-sm"
                >
                  <RefreshCw className={loadingListings ? 'animate-spin' : ''} /><span>Refresh</span>
                </button>
              </div>
              <FilterBar
                placeholder="Search food by name or provider..."
                search={listingFilters.search}
                onSearch={(e) => setListingFilters((p) => ({ ...p, search: e.target.value }))}
                onFilter={() => {
                  setListingsPage(1);
                  setRefreshListingsCounter((c) => c + 1);
                }}
              >
                <Select label="Status" className="sm:!w-52" value={listingFilters.status} onChange={(e) => setListingFilters((p) => ({ ...p, status: e.target.value }))} options={LISTING_STATUS_FILTERS} />
              </FilterBar>
              <ErrorAlert message={listingsError} />
              <TableShell loading={loadingListings} hasRows={listings.length > 0} empty="No food listings found">
                <table className="table">
                  <thead><tr><th>ID</th><th>Food Item</th><th>Provider</th><th className="min-w-60">Pickup Address</th><th>Quantity</th><th>Expiry</th><th>Status</th><th className="!text-right">Actions</th></tr></thead>
                  <tbody>
                    {listings.map((item) => (
                      <tr key={item.food_id}>
                        <td className="tnum text-sm text-muted-foreground">#{item.food_id}</td>
                        <td className="font-semibold">{item.food_name}</td>
                        <td className="text-muted-foreground">{item.donor_name}</td>
                        <td className="min-w-60 text-sm"><Place text={item.location || 'Location not specified'} /></td>
                        <td className="tnum whitespace-nowrap font-semibold text-primary">{item.quantity_available} {item.unit}</td>
                        <td className="whitespace-nowrap text-sm text-muted-foreground">{formatDate(item.expiry_at)}</td>
                        <td><StatusBadge status={item.status} /></td>
                        <td className="whitespace-nowrap text-right">
                          <span className="inline-flex items-center gap-2">
                            {item.status === 'PENDING_APPROVAL' && (
                              <>
                                <button type="button" onClick={() => handleListingAction(item.food_id, 'approve')} disabled={listingActionId === item.food_id} className="btn btn-primary btn-sm">Approve</button>
                                <button type="button" onClick={() => handleListingAction(item.food_id, 'reject')} disabled={listingActionId === item.food_id} className="btn btn-danger-soft btn-sm">Reject</button>
                              </>
                            )}
                            <button type="button" onClick={() => handleListingAction(item.food_id, 'delete')} disabled={listingActionId === item.food_id} title="Delete" aria-label={`Delete ${item.food_name}`} className="btn btn-ghost btn-icon hover:!text-destructive"><Trash2 /></button>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableShell>
              <Pagination page={listingsPage} totalPages={listingsPagination.totalPages} onPage={setListingsPage} summary={`Total ${listingsPagination.total} listings • Page ${listingsPage} of ${listingsPagination.totalPages}`} />
            </>
          )}

          {activeTab === 'requests' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="heading text-2xl sm:text-3xl">Food Requests Oversight</h2>
                <button
                  type="button"
                  onClick={() => {
                    setRequestsPage(1);
                    setRefreshRequestsCounter((c) => c + 1);
                  }}
                  className="btn btn-secondary btn-sm"
                >
                  <RefreshCw className={loadingRequests ? 'animate-spin' : ''} /><span>Refresh</span>
                </button>
              </div>
              <FilterBar
                placeholder="Search requests by food, receiver, or donor..."
                search={requestFilters.search}
                onSearch={(e) => setRequestFilters((p) => ({ ...p, search: e.target.value }))}
                onFilter={() => {
                  setRequestsPage(1);
                  setRefreshRequestsCounter((c) => c + 1);
                }}
              >
                <Select label="Status" className="sm:!w-52" value={requestFilters.status} onChange={(e) => setRequestFilters((p) => ({ ...p, status: e.target.value }))} options={REQUEST_STATUS_FILTERS} />
              </FilterBar>
              <ErrorAlert message={requestsError} />
              <TableShell loading={loadingRequests} hasRows={requests.length > 0} empty="No food requests found">
                <table className="table">
                  <thead><tr><th>Req ID</th><th>Food Item</th><th>Receiver</th><th className="min-w-60">Delivery Hub Address</th><th>Donor</th><th>Status</th><th className="!text-right">Actions</th></tr></thead>
                  <tbody>
                    {requests.map((r) => (
                      <tr key={r.request_id}>
                        <td className="tnum text-sm text-muted-foreground">#{r.request_id}</td>
                        <td className="font-semibold">{r.food_name}</td>
                        <td className="text-muted-foreground">{r.receiver_name}</td>
                        <td className="min-w-60 text-sm"><Place text={r.receiver_address || 'Address pending'} /></td>
                        <td className="text-muted-foreground">{r.donor_name}</td>
                        <td><StatusBadge status={r.request_status} /></td>
                        <td className="whitespace-nowrap text-right">
                          {r.request_status === 'PENDING' && (
                            <span className="inline-flex gap-2">
                              <button type="button" onClick={() => handleRequestAction(r.request_id, 'approve')} disabled={requestActionId === r.request_id} className="btn btn-primary btn-sm">Approve</button>
                              <button type="button" onClick={() => handleRequestAction(r.request_id, 'reject')} disabled={requestActionId === r.request_id} className="btn btn-danger-soft btn-sm">Reject</button>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableShell>
              <Pagination page={requestsPage} totalPages={requestsPagination.totalPages} onPage={setRequestsPage} summary={`Total ${requestsPagination.total} requests • Page ${requestsPage} of ${requestsPagination.totalPages}`} />
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <Modal
        open={showCreateUserModal}
        onClose={() => setShowCreateUserModal(false)}
        busy={createUserLoading}
        size="sm:max-w-lg"
        icon={UserPlus}
        title="Create User Account"
        footer={
          <>
            <button type="button" onClick={() => setShowCreateUserModal(false)} className="btn btn-ghost">Cancel</button>
            <button type="submit" form="create-user" disabled={createUserLoading} className="btn btn-primary">{createUserLoading && <RefreshCw className="animate-spin" />}Create</button>
          </>
        }
      >
        <form id="create-user" onSubmit={handleCreateUser} className="space-y-5 px-5 py-5 sm:px-7">
          {createUserMsg.text && (createUserMsg.type === 'success' ? <SuccessNote message={createUserMsg.text} /> : <ErrorAlert message={createUserMsg.text} />)}
          <Field label="Full Name *" htmlFor="new_name"><input id="new_name" type="text" required value={newUserData.name} onChange={(e) => setNewUserData((p) => ({ ...p, name: e.target.value }))} className="control" /></Field>
          <Field label="Email Address *" htmlFor="new_email"><input id="new_email" type="email" required autoComplete="off" value={newUserData.email} onChange={(e) => setNewUserData((p) => ({ ...p, email: e.target.value }))} className="control" /></Field>
          <Field label="Password *" htmlFor="new_password" hint="At least 8 characters"><input id="new_password" type="password" required minLength={8} autoComplete="new-password" value={newUserData.password} onChange={(e) => setNewUserData((p) => ({ ...p, password: e.target.value }))} className="control" /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Role *" htmlFor="new_role">
              <Select
                id="new_role"
                label="Role"
                value={newUserData.role}
                onChange={(e) =>
                  setNewUserData((p) => ({
                    ...p,
                    role: e.target.value,
                    account_type: 'INDIVIDUAL'
                  }))
                }
                options={ROLE_OPTIONS}
              />
            </Field>
            <Field label="Account Type *" htmlFor="new_account_type">
              <Select id="new_account_type" label="Account Type" value={newUserData.account_type} onChange={(e) => setNewUserData((p) => ({ ...p, account_type: e.target.value }))} options={newUserData.role === 'DONOR' ? ACCOUNT_OPTIONS.DONOR : ACCOUNT_OPTIONS.RECEIVER} />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default AdminDashboard;
