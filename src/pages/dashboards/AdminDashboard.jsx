import { useState, useEffect } from 'react';
import API from '../../services/api';
import {
  Users,
  Package,
  FileText,
  BarChart2,
  CheckCircle2,
  RefreshCw,
  Search,
  UserPlus,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  MapPin
} from 'lucide-react';
import { StatusBadge, StatCard, EmptyState, ErrorAlert } from '../../components/StatusBadge';
import { formatDate } from '../../utils/format';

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
    if (!window.confirm(`Are you sure you want to ${action} this user?`)) return;
    setUserActionId(userId);
    try {
      await API.patch(`/admin/users/${userId}/${action}`);
      setRefreshUsersCounter((c) => c + 1);
    } catch (err) {
      alert(err.response?.data?.message || `Failed to ${action} user`);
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
      if (!window.confirm('Are you sure you want to delete this listing permanently?')) return;
      setListingActionId(listingId);
      try {
        await API.delete(`/admin/food-listings/${listingId}`);
        setRefreshListingsCounter((c) => c + 1);
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete listing');
      } finally {
        setListingActionId(null);
      }
      return;
    }

    setListingActionId(listingId);
    try {
      await API.patch(`/admin/food-listings/${listingId}/${action}`);
      setRefreshListingsCounter((c) => c + 1);
    } catch (err) {
      alert(err.response?.data?.message || `Failed to ${action} listing`);
    } finally {
      setListingActionId(null);
    }
  };

  const handleRequestAction = async (requestId, action) => {
    setRequestActionId(requestId);
    try {
      await API.patch(`/admin/food-requests/${requestId}/${action}`);
      setRefreshRequestsCounter((c) => c + 1);
    } catch (err) {
      alert(err.response?.data?.message || `Failed to ${action} request`);
    } finally {
      setRequestActionId(null);
    }
  };

  const userStats = (stats && (stats.users || stats.userStats)) || {};
  const foodStats = (stats && (stats.food || stats.foodStats)) || {};
  const requestStats = (stats && (stats.requests || stats.requestStats)) || {};
  const donationStats = (stats && (stats.donations || stats.donationStats)) || {};

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm text-muted-foreground">Admin Control Panel</p>
            <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-bold text-warning">
              ADMIN
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold text-foreground">
            Hi, {user?.name || 'Administrator'}
          </h1>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex gap-1 border-b pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('overview')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
            activeTab === 'overview'
              ? 'bg-secondary text-secondary-foreground shadow-xs'
              : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
          }`}
        >
          <BarChart2 className="h-4 w-4" />
          <span>System Overview</span>
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
            activeTab === 'users'
              ? 'bg-secondary text-secondary-foreground shadow-xs'
              : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Manage Users</span>
        </button>

        <button
          onClick={() => setActiveTab('listings')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
            activeTab === 'listings'
              ? 'bg-secondary text-secondary-foreground shadow-xs'
              : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
          }`}
        >
          <Package className="h-4 w-4" />
          <span>Food Listings</span>
        </button>

        <button
          onClick={() => setActiveTab('requests')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
            activeTab === 'requests'
              ? 'bg-secondary text-secondary-foreground shadow-xs'
              : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>Food Requests</span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="mt-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-foreground">Platform Analytics</h2>
            <button
              onClick={() => setRefreshStatsCounter((c) => c + 1)}
              disabled={loadingStats}
              className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingStats ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {statsError && <ErrorAlert message={statsError} />}

          {stats && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                  Users
                </p>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <StatCard label="Total Users" value={userStats.totalUsers || 0} />
                  <StatCard label="Donors" value={userStats.totalDonors || 0} />
                  <StatCard label="Receivers" value={userStats.totalReceivers || 0} />
                  <StatCard label="Admins" value={userStats.totalAdmins || 0} />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                  Food Listings
                </p>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <StatCard label="Total Listings" value={foodStats.totalFoodListings || 0} />
                  <StatCard label="Available" value={foodStats.availableFood || 0} />
                  <StatCard
                    label="Reserved"
                    value={
                      (Number(foodStats.partiallyReserved) || 0) +
                      (Number(foodStats.reservedFood) || 0)
                    }
                  />
                  <StatCard label="Completed" value={foodStats.completedFood || 0} />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                  Impact
                </p>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <StatCard label="Total Requests" value={requestStats.totalRequests || 0} />
                  <StatCard label="Pending Review" value={requestStats.pendingRequests || 0} />
                  <StatCard label="Fulfilled" value={requestStats.completedRequests || 0} />
                  <StatCard label="Rescued Units" value={donationStats.totalQuantityDonated || 0} />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MANAGE USERS */}
      {activeTab === 'users' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-foreground">User Management</h2>
            <button
              onClick={() => setShowCreateUserModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-xs hover:bg-primary/90"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add User</span>
            </button>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by name, email, phone..."
                value={userFilters.search}
                onChange={(e) => setUserFilters((p) => ({ ...p, search: e.target.value }))}
                className="flex h-9 w-full rounded-md border border-input bg-card pl-9 pr-3 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>

            <select
              value={userFilters.role}
              onChange={(e) => setUserFilters((p) => ({ ...p, role: e.target.value }))}
              className="flex h-9 rounded-md border border-input bg-card px-2.5 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">All Roles</option>
              <option value="DONOR">Donors</option>
              <option value="RECEIVER">Receivers</option>
              <option value="ADMIN">Admins</option>
            </select>

            <select
              value={userFilters.status}
              onChange={(e) => setUserFilters((p) => ({ ...p, status: e.target.value }))}
              className="flex h-9 rounded-md border border-input bg-card px-2.5 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="DEACTIVATED">Deactivated</option>
            </select>

            <button
              onClick={() => {
                setUsersPage(1);
                setRefreshUsersCounter((c) => c + 1);
              }}
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90"
            >
              Filter
            </button>
          </div>

          {usersError && <ErrorAlert message={usersError} />}

          {/* Table */}
          <div className="overflow-x-auto rounded-2xl border bg-card shadow-card">
            {loadingUsers ? (
              <div className="flex justify-center py-12 text-muted-foreground">
                <RefreshCw className="h-6 w-6 animate-spin" />
              </div>
            ) : usersList.length > 0 ? (
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/50 text-xs font-semibold text-muted-foreground">
                  <tr>
                    <th className="p-3">ID</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Role</th>
                    <th className="p-3 min-w-[220px]">
                      <div className="flex items-center gap-1.5 text-primary">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="text-muted-foreground">Address</span>
                      </div>
                    </th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {usersList.map((u) => (
                    <tr key={u.user_id} className="hover:bg-muted/30">
                      <td className="p-3 text-xs text-muted-foreground">#{u.user_id}</td>
                      <td className="p-3 font-semibold text-foreground">{u.name}</td>
                      <td className="p-3 text-muted-foreground">{u.email}</td>
                      <td className="p-3">
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                          {u.role}
                        </span>
                      </td>
                      <td className="p-3 text-xs min-w-[220px]">
                        {u.address ? (
                          <div className="flex items-start gap-1.5 text-foreground">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary mt-0.5" />
                            <span className="font-medium">{u.address}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground/50 italic">Not set</span>
                        )}
                      </td>
                      <td className="p-3">
                        <StatusBadge status={u.account_status} />
                      </td>
                      <td className="p-3 text-right">
                        {Number(u.user_id) === Number(user?.user_id) ? (
                          <span className="text-xs text-muted-foreground">Current account</span>
                        ) : u.account_status === 'ACTIVE' ? (
                          <div className="inline-flex gap-1.5">
                            <button
                              onClick={() => handleUserStatusAction(u.user_id, 'suspend')}
                              disabled={userActionId === u.user_id}
                              className="rounded-md border border-warning/30 bg-warning-soft px-2 py-1 text-xs font-semibold text-warning hover:bg-warning/20"
                            >
                              Suspend
                            </button>
                            <button
                              onClick={() => handleUserStatusAction(u.user_id, 'deactivate')}
                              disabled={userActionId === u.user_id}
                              className="rounded-md border border-destructive/30 bg-destructive/10 px-2 py-1 text-xs font-semibold text-destructive hover:bg-destructive/20"
                            >
                              Deactivate
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleUserStatusAction(u.user_id, 'reactivate')}
                            disabled={userActionId === u.user_id}
                            className="rounded-md border border-primary/30 bg-primary-soft px-2 py-1 text-xs font-semibold text-primary hover:bg-primary/20"
                          >
                            Reactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-6">
                <EmptyState title="No users found" text="Try adjusting your search or filters." />
              </div>
            )}
          </div>

          {/* Users Pagination */}
          {usersPagination.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
              <span>
                Total {usersPagination.totalUsers} users • Page {usersPage} of {usersPagination.totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                  disabled={usersPage <= 1}
                  className="rounded-md border border-input p-1 hover:bg-secondary disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setUsersPage((p) => Math.min(usersPagination.totalPages, p + 1))}
                  disabled={usersPage >= usersPagination.totalPages}
                  className="rounded-md border border-input p-1 hover:bg-secondary disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FOOD LISTINGS */}
      {activeTab === 'listings' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-foreground">Food Listings Administration</h2>
            <button
              onClick={() => {
                setListingsPage(1);
                setRefreshListingsCounter((c) => c + 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingListings ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search food by name or provider..."
                value={listingFilters.search}
                onChange={(e) => setListingFilters((p) => ({ ...p, search: e.target.value }))}
                className="flex h-9 w-full rounded-md border border-input bg-card pl-9 pr-3 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>

            <select
              value={listingFilters.status}
              onChange={(e) => setListingFilters((p) => ({ ...p, status: e.target.value }))}
              className="flex h-9 rounded-md border border-input bg-card px-2.5 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">All Statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="PARTIALLY_RESERVED">Partially reserved</option>
              <option value="RESERVED">Reserved</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="COMPLETED">Completed</option>
              <option value="EXPIRED">Expired</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="REJECTED">Rejected</option>
            </select>

            <button
              onClick={() => {
                setListingsPage(1);
                setRefreshListingsCounter((c) => c + 1);
              }}
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90"
            >
              Filter
            </button>
          </div>

          {listingsError && <ErrorAlert message={listingsError} />}

          <div className="overflow-x-auto rounded-2xl border bg-card shadow-card">
            {loadingListings ? (
              <div className="flex justify-center py-12 text-muted-foreground">
                <RefreshCw className="h-6 w-6 animate-spin" />
              </div>
            ) : listings.length > 0 ? (
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/50 text-xs font-semibold text-muted-foreground">
                  <tr>
                    <th className="p-3">ID</th>
                    <th className="p-3">Food Item</th>
                    <th className="p-3">Provider</th>
                    <th className="p-3 min-w-[260px]">
                      <div className="flex items-center gap-1.5 text-primary">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="text-muted-foreground">Pickup Address</span>
                      </div>
                    </th>
                    <th className="p-3">Quantity</th>
                    <th className="p-3">Expiry</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {listings.map((item) => (
                    <tr key={item.food_id} className="hover:bg-muted/30">
                      <td className="p-3 text-xs text-muted-foreground">#{item.food_id}</td>
                      <td className="p-3 font-semibold text-foreground">{item.food_name}</td>
                      <td className="p-3 text-muted-foreground">{item.donor_name}</td>
                      <td className="p-3 text-xs min-w-[260px]">
                        <div className="flex items-start gap-1.5 text-foreground">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary mt-0.5" />
                          <span className="font-medium">{item.location || 'Location not specified'}</span>
                        </div>
                      </td>
                      <td className="p-3 text-primary font-medium">
                        {item.quantity_available} {item.unit}
                      </td>
                      <td className="p-3 text-xs text-muted-foreground">{formatDate(item.expiry_at)}</td>
                      <td className="p-3">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {item.status === 'PENDING_APPROVAL' && (
                            <>
                              <button
                                onClick={() => handleListingAction(item.food_id, 'approve')}
                                disabled={listingActionId === item.food_id}
                                className="rounded-md bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleListingAction(item.food_id, 'reject')}
                                disabled={listingActionId === item.food_id}
                                className="rounded-md border border-destructive/30 bg-destructive/10 px-2 py-1 text-xs font-semibold text-destructive hover:bg-destructive/20"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => handleListingAction(item.food_id, 'delete')}
                            disabled={listingActionId === item.food_id}
                            className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-6">
                <EmptyState title="No food listings found" text="Try adjusting your search or filters." />
              </div>
            )}
          </div>

          {/* Listings Pagination */}
          {listingsPagination.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
              <span>
                Total {listingsPagination.total} listings • Page {listingsPage} of {listingsPagination.totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setListingsPage((p) => Math.max(1, p - 1))}
                  disabled={listingsPage <= 1}
                  className="rounded-md border border-input p-1 hover:bg-secondary disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setListingsPage((p) => Math.min(listingsPagination.totalPages, p + 1))}
                  disabled={listingsPage >= listingsPagination.totalPages}
                  className="rounded-md border border-input p-1 hover:bg-secondary disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: FOOD REQUESTS */}
      {activeTab === 'requests' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-foreground">Food Requests Oversight</h2>
            <button
              onClick={() => {
                setRequestsPage(1);
                setRefreshRequestsCounter((c) => c + 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingRequests ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search requests by food, receiver, or donor..."
                value={requestFilters.search}
                onChange={(e) => setRequestFilters((p) => ({ ...p, search: e.target.value }))}
                className="flex h-9 w-full rounded-md border border-input bg-card pl-9 pr-3 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>

            <select
              value={requestFilters.status}
              onChange={(e) => setRequestFilters((p) => ({ ...p, status: e.target.value }))}
              className="flex h-9 rounded-md border border-input bg-card px-2.5 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="COMPLETED">Completed</option>
            </select>

            <button
              onClick={() => {
                setRequestsPage(1);
                setRefreshRequestsCounter((c) => c + 1);
              }}
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90"
            >
              Filter
            </button>
          </div>

          {requestsError && <ErrorAlert message={requestsError} />}

          <div className="overflow-x-auto rounded-2xl border bg-card shadow-card">
            {loadingRequests ? (
              <div className="flex justify-center py-12 text-muted-foreground">
                <RefreshCw className="h-6 w-6 animate-spin" />
              </div>
            ) : requests.length > 0 ? (
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/50 text-xs font-semibold text-muted-foreground">
                  <tr>
                    <th className="p-3">Req ID</th>
                    <th className="p-3">Food Item</th>
                    <th className="p-3">Receiver</th>
                    <th className="p-3 min-w-[260px]">
                      <div className="flex items-center gap-1.5 text-primary">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="text-muted-foreground">Delivery Hub Address</span>
                      </div>
                    </th>
                    <th className="p-3">Donor</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {requests.map((r) => (
                    <tr key={r.request_id} className="hover:bg-muted/30">
                      <td className="p-3 text-xs text-muted-foreground">#{r.request_id}</td>
                      <td className="p-3 font-semibold text-foreground">{r.food_name}</td>
                      <td className="p-3 text-muted-foreground">{r.receiver_name}</td>
                      <td className="p-3 text-xs min-w-[260px]">
                        <div className="flex items-start gap-1.5 text-foreground">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary mt-0.5" />
                          <span className="font-medium">{r.receiver_address || 'Address pending'}</span>
                        </div>
                      </td>
                      <td className="p-3 text-muted-foreground">{r.donor_name}</td>
                      <td className="p-3">
                        <StatusBadge status={r.request_status} />
                      </td>
                      <td className="p-3 text-right">
                        {r.request_status === 'PENDING' && (
                          <div className="inline-flex gap-1.5">
                            <button
                              onClick={() => handleRequestAction(r.request_id, 'approve')}
                              disabled={requestActionId === r.request_id}
                              className="rounded-md bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleRequestAction(r.request_id, 'reject')}
                              disabled={requestActionId === r.request_id}
                              className="rounded-md border border-destructive/30 bg-destructive/10 px-2 py-1 text-xs font-semibold text-destructive hover:bg-destructive/20"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-6">
                <EmptyState title="No food requests found" text="Try adjusting your search or filters." />
              </div>
            )}
          </div>

          {/* Requests Pagination */}
          {requestsPagination.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
              <span>
                Total {requestsPagination.total} requests • Page {requestsPage} of {requestsPagination.totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setRequestsPage((p) => Math.max(1, p - 1))}
                  disabled={requestsPage <= 1}
                  className="rounded-md border border-input p-1 hover:bg-secondary disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setRequestsPage((p) => Math.min(requestsPagination.totalPages, p + 1))}
                  disabled={requestsPage >= requestsPagination.totalPages}
                  className="rounded-md border border-input p-1 hover:bg-secondary disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create User Modal */}
      {showCreateUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-xl">
            <div className="flex items-center justify-between border-b pb-4">
              <h2 className="font-display text-xl font-bold text-foreground">Create User Account</h2>
              <button
                onClick={() => setShowCreateUserModal(false)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {createUserMsg.text && (
              <div className="mt-4">
                {createUserMsg.type === 'success' ? (
                  <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary-soft p-3 text-sm font-medium text-primary">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{createUserMsg.text}</span>
                  </div>
                ) : (
                  <ErrorAlert message={createUserMsg.text} />
                )}
              </div>
            )}

            <form onSubmit={handleCreateUser} className="mt-4 space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newUserData.name}
                  onChange={(e) => setNewUserData((p) => ({ ...p, name: e.target.value }))}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Email Address *</label>
                <input
                  type="email"
                  required
                  value={newUserData.email}
                  onChange={(e) => setNewUserData((p) => ({ ...p, email: e.target.value }))}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newUserData.password}
                  onChange={(e) => setNewUserData((p) => ({ ...p, password: e.target.value }))}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Role *</label>
                  <select
                    value={newUserData.role}
                    onChange={(e) =>
                      setNewUserData((p) => ({
                        ...p,
                        role: e.target.value,
                        account_type: 'INDIVIDUAL'
                      }))
                    }
                    className="flex h-9 w-full rounded-md border border-input bg-card px-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="RECEIVER">Receiver (NGO)</option>
                    <option value="DONOR">Donor (Provider)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Account Type *</label>
                  <select
                    value={newUserData.account_type}
                    onChange={(e) => setNewUserData((p) => ({ ...p, account_type: e.target.value }))}
                    className="flex h-9 w-full rounded-md border border-input bg-card px-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {newUserData.role === 'DONOR' ? (
                      <>
                        <option value="RESTAURANT">Restaurant</option>
                        <option value="HOTEL">Hotel</option>
                        <option value="SUPERMARKET">Supermarket</option>
                        <option value="INDIVIDUAL">Individual</option>
                      </>
                    ) : (
                      <>
                        <option value="NGO">NGO</option>
                        <option value="INDIVIDUAL">Individual</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateUserModal(false)}
                  className="rounded-lg border border-input bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createUserLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 disabled:opacity-50"
                >
                  {createUserLoading && <RefreshCw className="h-3 w-3 animate-spin" />}
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
