import React, { useState, useEffect } from 'react';
import { userAPI } from '../services/api';
import { Transaction, Bet } from '../types';
import { toast } from 'react-toastify';

const Transactions: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'transactions' | 'bets'>('transactions');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [bets, setBets] = useState<Bet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchData();
  }, [activeTab, page]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      if (activeTab === 'transactions') {
        const response = await userAPI.getTransactions({ page, limit: 20 });
        setTransactions(response.data.data.transactions);
        setTotalPages(response.data.data.pagination.pages);
      } else {
        const response = await userAPI.getBets({ page, limit: 20 });
        setBets(response.data.data.bets);
        setTotalPages(response.data.data.pagination.pages);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch data');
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

  const getBetStatusColor = (status: string) => {
    switch (status) {
      case 'cashed_out':
        return 'text-success';
      case 'crashed':
        return 'text-danger';
      case 'cancelled':
        return 'text-gray-400';
      default:
        return 'text-white';
    }
  };

  return (
    <div className="min-h-screen bg-dark p-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-6">History</h1>

        {/* Tabs */}
        <div className="flex space-x-4 mb-6">
          <button
            onClick={() => {
              setActiveTab('transactions');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-lg font-medium ${
              activeTab === 'transactions'
                ? 'bg-primary text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Transactions
          </button>
          <button
            onClick={() => {
              setActiveTab('bets');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-lg font-medium ${
              activeTab === 'bets'
                ? 'bg-primary text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Bets
          </button>
        </div>

        {/* Content */}
        <div className="card overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mx-auto"></div>
            </div>
          ) : activeTab === 'transactions' ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Date</th>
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
                      <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                        No transactions found
                      </td>
                    </tr>
                  ) : (
                    transactions.map((transaction) => (
                      <tr key={transaction.id} className="hover:bg-gray-800/50">
                        <td className="px-4 py-3 text-white">
                          {new Date(transaction.createdAt).toLocaleString()}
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
                        <td className="px-4 py-3 text-gray-400 font-mono">
                          KES {transaction.balanceBefore.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-white font-mono">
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
                          {transaction.reference || transaction.mpesaReceipt || '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Date</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Round</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Panel</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Bet Amount</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Auto Cashout</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Cashed Out</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Win Amount</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {bets.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                        No bets found
                      </td>
                    </tr>
                  ) : (
                    bets.map((bet) => (
                      <tr key={bet.id} className="hover:bg-gray-800/50">
                        <td className="px-4 py-3 text-white">
                          {new Date(bet.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-white font-mono">{bet.roundIdentifier}</td>
                        <td className="px-4 py-3 text-white capitalize">{bet.panel}</td>
                        <td className="px-4 py-3 text-white font-mono">
                          KES {bet.betAmount.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-gray-400 font-mono">
                          {bet.autoCashout ? `${bet.autoCashout.toFixed(2)}x` : '-'}
                        </td>
                        <td className="px-4 py-3 text-gray-400 font-mono">
                          {bet.cashedOutAt ? `${bet.cashedOutAt.toFixed(2)}x` : '-'}
                        </td>
                        <td className="px-4 py-3 font-mono">
                          {bet.cashoutAmount ? (
                            <span className="text-success">
                              KES {bet.cashoutAmount.toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium capitalize ${getBetStatusColor(
                              bet.status
                            )} bg-gray-800`}
                          >
                            {bet.status.replace('_', ' ')}
                          </span>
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

export default Transactions;
