import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { toast } from 'react-toastify';

interface Transaction {
  id: number;
  username: string;
  type: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  reference: string | null;
  description: string | null;
  status: string;
  createdAt: string;
}

const AdminTransactions: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [type, setType] = useState<string>('');

  useEffect(() => {
    fetchTransactions();
  }, [page, type]);

  const fetchTransactions = async () => {
    setIsLoading(true);
    try {
      const response = await adminAPI.getTransactions({
        page,
        limit: 20,
        type: type || undefined,
      });
      setTransactions(response.data.data.transactions);
      setTotalPages(response.data.data.pagination.pages);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch transactions');
    } finally {
      setIsLoading(false);
    }
  };

  const getTransactionTypeColor = (type: string) => {
    switch (type) {
      case 'deposit':
        return 'text-success';
      case 'withdrawal':
        return 'text-danger';
      case 'bet':
        return 'text-warning';
      case 'win':
        return 'text-accent';
      case 'bonus':
        return 'text-info';
      case 'refund':
        return 'text-gray-400';
      default:
        return 'text-white';
    }
  };

  return (
    <div className="min-h-screen bg-dark p-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-6">All Transactions</h1>

        {/* Filters */}
        <div className="card p-4 mb-4">
          <div className="flex flex-wrap gap-4">
            <select
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setPage(1);
              }}
              className="input-field w-48"
            >
              <option value="">All Types</option>
              <option value="deposit">Deposit</option>
              <option value="withdrawal">Withdrawal</option>
              <option value="bet">Bet</option>
              <option value="win">Win</option>
              <option value="bonus">Bonus</option>
              <option value="refund">Refund</option>
            </select>
          </div>
        </div>

        {/* Transactions Table */}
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
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Date</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">User</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Type</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Amount</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Balance Before</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Balance After</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Status</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                        No transactions found
                      </td>
                    </tr>
                  ) : (
                    transactions.map((transaction) => (
                      <tr key={transaction.id} className="hover:bg-gray-800/50">
                        <td className="px-4 py-3 text-white text-sm">
                          {new Date(transaction.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-white font-medium">
                          {transaction.username}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`capitalize font-medium ${getTransactionTypeColor(transaction.type)}`}>
                            {transaction.type}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono">
                          <span className={transaction.amount >= 0 ? 'text-success' : 'text-danger'}>
                            {transaction.amount >= 0 ? '+' : ''}
                            KES {transaction.amount.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-400 font-mono text-sm">
                          KES {transaction.balanceBefore.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-white font-mono text-sm">
                          KES {transaction.balanceAfter.toFixed(2)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${
                              transaction.status === 'completed'
                                ? 'bg-success/20 text-success'
                                : transaction.status === 'pending'
                                ? 'bg-warning/20 text-warning'
                                : transaction.status === 'failed'
                                ? 'bg-danger/20 text-danger'
                                : 'bg-gray-700 text-gray-400'
                            }`}
                          >
                            {transaction.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-400 text-sm">
                          {transaction.reference || transaction.description || '-'}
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
      </div>
    </div>
  );
};

export default AdminTransactions;
