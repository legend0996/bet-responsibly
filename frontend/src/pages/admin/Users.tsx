import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { AdminUser } from '../../types';
import { toast } from 'react-toastify';

const AdminUsers: React.FC = () => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>('');
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [isAddBalanceModalOpen, setIsAddBalanceModalOpen] = useState(false);
  const [addBalanceAmount, setAddBalanceAmount] = useState('');
  const [addBalanceReason, setAddBalanceReason] = useState('');

  useEffect(() => {
    fetchUsers();
  }, [page, search, status]);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const response = await adminAPI.getUsers({
        page,
        limit: 20,
        search: search || undefined,
        status: status || undefined,
      });
      setUsers(response.data.data.users);
      setTotalPages(response.data.data.pagination.pages);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch users');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleStatus = async (userId: number) => {
    try {
      await adminAPI.toggleUserStatus(userId);
      toast.success('User status updated');
      fetchUsers();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update user status');
    }
  };

  const handleAddBalance = async () => {
    if (!selectedUser || !addBalanceAmount) return;

    try {
      await adminAPI.addBalance(selectedUser.id, {
        amount: parseFloat(addBalanceAmount),
        reason: addBalanceReason,
      });
      toast.success('Balance added successfully');
      setIsAddBalanceModalOpen(false);
      setAddBalanceAmount('');
      setAddBalanceReason('');
      setSelectedUser(null);
      fetchUsers();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to add balance');
    }
  };

  const openAddBalanceModal = (user: AdminUser) => {
    setSelectedUser(user);
    setIsAddBalanceModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-dark p-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-6">Users Management</h1>

        {/* Filters */}
        <div className="card p-4 mb-4">
          <div className="flex flex-wrap gap-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users..."
              className="input-field flex-1 min-w-[200px]"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="input-field w-40"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <button
              onClick={() => {
                setPage(1);
                fetchUsers();
              }}
              className="btn-primary"
            >
              Search
            </button>
          </div>
        </div>

        {/* Users Table */}
        <div className="card overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mx-auto"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">User</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Balance</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Deposits</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Bets</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Wins</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Status</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Joined</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                        No users found
                      </td>
                    </tr>
                  ) : (
                    users.map((user) => (
                      <tr key={user.id} className="hover:bg-gray-800/50">
                        <td className="px-4 py-3">
                          <div>
                            <p className="text-white font-medium">{user.username}</p>
                            <p className="text-gray-400 text-sm">{user.email}</p>
                            <p className="text-gray-500 text-sm">{user.phone}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-primary font-mono font-bold">
                            KES {user.balance.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-400 font-mono">
                          KES {user.totalDeposits.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-gray-400 font-mono">
                          KES {user.totalBets.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-accent font-mono">
                          KES {user.totalWins.toFixed(2)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${
                              user.isActive
                                ? 'bg-success/20 text-success'
                                : 'bg-danger/20 text-danger'
                            }`}
                          >
                            {user.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-400 text-sm">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex space-x-2">
                            <button
                              onClick={() => openAddBalanceModal(user)}
                              className="px-3 py-1 bg-primary hover:bg-primary-dark rounded text-xs text-white"
                            >
                              + Balance
                            </button>
                            <button
                              onClick={() => handleToggleStatus(user.id)}
                              className={`px-3 py-1 rounded text-xs text-white ${
                                user.isActive
                                  ? 'bg-danger hover:bg-danger-dark'
                                  : 'bg-success hover:bg-success-dark'
                              }`}
                            >
                              {user.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center space-x-2 mt-6">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 rounded-lg text-white"
            >
              Previous
            </button>
            <span className="text-gray-400">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 rounded-lg text-white"
            >
              Next
            </button>
          </div>
        )}

        {/* Add Balance Modal */}
        {isAddBalanceModalOpen && selectedUser && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="card p-6 max-w-md w-full">
              <h2 className="text-xl font-bold text-white mb-4">
                Add Balance to {selectedUser.username}
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">
                    Current Balance
                  </label>
                  <p className="text-primary font-mono text-lg">
                    KES {selectedUser.balance.toFixed(2)}
                  </p>
                </div>
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">
                    Amount to Add (KES)
                  </label>
                  <input
                    type="number"
                    value={addBalanceAmount}
                    onChange={(e) => setAddBalanceAmount(e.target.value)}
                    className="input-field"
                    placeholder="Enter amount"
                    min="0.01"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">
                    Reason (Optional)
                  </label>
                  <input
                    type="text"
                    value={addBalanceReason}
                    onChange={(e) => setAddBalanceReason(e.target.value)}
                    className="input-field"
                    placeholder="Enter reason"
                  />
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={handleAddBalance}
                    disabled={!addBalanceAmount}
                    className="flex-1 btn-primary disabled:opacity-50"
                  >
                    Add Balance
                  </button>
                  <button
                    onClick={() => {
                      setIsAddBalanceModalOpen(false);
                      setSelectedUser(null);
                      setAddBalanceAmount('');
                      setAddBalanceReason('');
                    }}
                    className="flex-1 btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminUsers;
