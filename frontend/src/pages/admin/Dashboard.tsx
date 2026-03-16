import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI } from '../../services/api';
import { DashboardStats } from '../../types';
import { toast } from 'react-toastify';

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      const response = await adminAPI.getDashboardStats();
      setStats(response.data.data);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch stats');
    } finally {
      setIsLoading(false);
    }
  };

  const getHistoryColor = (crashPoint: number) => {
    if (crashPoint < 2) return 'text-danger';
    if (crashPoint < 5) return 'text-warning';
    if (crashPoint < 10) return 'text-primary';
    return 'text-info';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-dark p-4 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark p-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-6">Admin Dashboard</h1>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* Users Stats */}
          <div className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-400 text-sm">Total Users</h3>
              <span className="text-2xl">👥</span>
            </div>
            <p className="text-3xl font-bold text-white">{stats?.users.total || 0}</p>
            <div className="flex justify-between mt-2 text-sm">
              <span className="text-success">{stats?.users.active || 0} Active</span>
              <span className="text-danger">{stats?.users.inactive || 0} Inactive</span>
            </div>
          </div>

          {/* Online Users */}
          <div className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-400 text-sm">Online Now</h3>
              <span className="text-2xl">🟢</span>
            </div>
            <p className="text-3xl font-bold text-primary">{stats?.users.online || 0}</p>
            <p className="text-gray-500 text-sm mt-2">
              {stats?.users.newToday || 0} new today
            </p>
          </div>

          {/* Deposits */}
          <div className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-400 text-sm">Total Deposits</h3>
              <span className="text-2xl">💰</span>
            </div>
            <p className="text-3xl font-bold text-success">
              KES {stats?.transactions.totalDeposits.toFixed(2) || '0.00'}
            </p>
            <p className="text-gray-500 text-sm mt-2">
              Today: KES {stats?.transactions.depositsToday.toFixed(2) || '0.00'}
            </p>
          </div>

          {/* Withdrawals */}
          <div className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-400 text-sm">Total Withdrawals</h3>
              <span className="text-2xl">💸</span>
            </div>
            <p className="text-3xl font-bold text-danger">
              KES {stats?.transactions.totalWithdrawals.toFixed(2) || '0.00'}
            </p>
            <p className="text-gray-500 text-sm mt-2">
              Today: KES {stats?.transactions.withdrawalsToday.toFixed(2) || '0.00'}
            </p>
          </div>

          {/* Total Bets */}
          <div className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-400 text-sm">Total Bets</h3>
              <span className="text-2xl">🎲</span>
            </div>
            <p className="text-3xl font-bold text-white">
              KES {stats?.bets.totalBets.toFixed(2) || '0.00'}
            </p>
            <p className="text-gray-500 text-sm mt-2">
              {stats?.bets.totalBetCount || 0} bets placed
            </p>
          </div>

          {/* Total Payouts */}
          <div className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-400 text-sm">Total Payouts</h3>
              <span className="text-2xl">🏆</span>
            </div>
            <p className="text-3xl font-bold text-accent">
              KES {stats?.bets.totalPayouts.toFixed(2) || '0.00'}
            </p>
            <p className="text-gray-500 text-sm mt-2">
              Today: KES {stats?.bets.betsToday.toFixed(2) || '0.00'}
            </p>
          </div>

          {/* Profit */}
          <div className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-400 text-sm">Platform Profit</h3>
              <span className="text-2xl">📈</span>
            </div>
            <p className={`text-3xl font-bold ${(stats?.bets.profit || 0) >= 0 ? 'text-success' : 'text-danger'}`}>
              KES {stats?.bets.profit.toFixed(2) || '0.00'}
            </p>
            <p className="text-gray-500 text-sm mt-2">
              {(stats?.bets.profit || 0) >= 0 ? 'Profit' : 'Loss'}
            </p>
          </div>

          {/* Quick Actions */}
          <div className="card p-4">
            <h3 className="text-gray-400 text-sm mb-3">Quick Actions</h3>
            <div className="space-y-2">
              <Link
                to="/admin/users"
                className="block w-full py-2 px-3 bg-gray-700 hover:bg-gray-600 rounded text-sm text-white text-center"
              >
                Manage Users
              </Link>
              <Link
                to="/admin/settings"
                className="block w-full py-2 px-3 bg-primary hover:bg-primary-dark rounded text-sm text-white text-center"
              >
                Settings
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Rounds */}
        <div className="card p-4">
          <h2 className="text-xl font-bold text-white mb-4">Recent Rounds</h2>
          <div className="flex flex-wrap gap-2">
            {stats?.recentRounds.slice(0, 20).map((round, index) => (
              <div
                key={index}
                className={`px-3 py-2 rounded-lg text-sm font-mono font-bold ${getHistoryColor(
                  round.crashPoint
                )} bg-gray-800`}
              >
                <div>{round.crashPoint.toFixed(2)}x</div>
                <div className="text-xs text-gray-500">
                  Bets: {round.totalBets}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
