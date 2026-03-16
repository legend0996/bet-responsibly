import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { GameRound } from '../../types';
import { toast } from 'react-toastify';

const AdminRounds: React.FC = () => {
  const [rounds, setRounds] = useState<GameRound[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedRound, setSelectedRound] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetchRounds();
  }, [page]);

  const fetchRounds = async () => {
    setIsLoading(true);
    try {
      const response = await adminAPI.getRounds({ page, limit: 20 });
      setRounds(response.data.data.rounds);
      setTotalPages(response.data.data.pagination.pages);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch rounds');
    } finally {
      setIsLoading(false);
    }
  };

  const viewRoundDetails = async (roundId: string) => {
    try {
      const response = await adminAPI.getRound(roundId);
      setSelectedRound(response.data.data);
      setIsModalOpen(true);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch round details');
    }
  };

  const getHistoryColor = (crashPoint: number) => {
    if (crashPoint < 2) return 'text-danger';
    if (crashPoint < 5) return 'text-warning';
    if (crashPoint < 10) return 'text-primary';
    return 'text-info';
  };

  return (
    <div className="min-h-screen bg-dark p-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-6">Game Rounds</h1>

        {/* Rounds Table */}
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
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Round ID</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Crash Point</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Status</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Total Bets</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Bet Amount</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Payout</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Profit</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Started At</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {rounds.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-gray-400">
                        No rounds found
                      </td>
                    </tr>
                  ) : (
                    rounds.map((round) => (
                      <tr key={round.id} className="hover:bg-gray-800/50">
                        <td className="px-4 py-3 text-white font-mono text-sm">
                          {round.roundId}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`font-mono font-bold ${getHistoryColor(round.crashPoint)}`}>
                            {round.crashPoint.toFixed(2)}x
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium capitalize ${
                              round.status === 'crashed'
                                ? 'bg-danger/20 text-danger'
                                : round.status === 'active'
                                ? 'bg-success/20 text-success'
                                : 'bg-gray-700 text-gray-400'
                            }`}
                          >
                            {round.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-white">
                          {round.totalBets}
                        </td>
                        <td className="px-4 py-3 text-gray-400 font-mono">
                          KES {round.totalBetAmount.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-accent font-mono">
                          KES {round.totalPayout.toFixed(2)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`font-mono ${
                              round.totalBetAmount - round.totalPayout >= 0
                                ? 'text-success'
                                : 'text-danger'
                            }`}
                          >
                            KES {(round.totalBetAmount - round.totalPayout).toFixed(2)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-400 text-sm">
                          {round.startedAt
                            ? new Date(round.startedAt).toLocaleString()
                            : '-'}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => viewRoundDetails(round.roundId)}
                            className="px-3 py-1 bg-primary hover:bg-primary-dark rounded text-xs text-white"
                          >
                            View
                          </button>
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

        {/* Round Details Modal */}
        {isModalOpen && selectedRound && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="card p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-white">
                  Round Details: {selectedRound.round.roundId}
                </h2>
                <button
                  onClick={() => {
                    setIsModalOpen(false);
                    setSelectedRound(null);
                  }}
                  className="text-gray-400 hover:text-white"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-gray-800 rounded-lg p-3">
                  <p className="text-gray-400 text-sm">Crash Point</p>
                  <p className={`text-xl font-bold font-mono ${getHistoryColor(selectedRound.round.crashPoint)}`}>
                    {selectedRound.round.crashPoint.toFixed(2)}x
                  </p>
                </div>
                <div className="bg-gray-800 rounded-lg p-3">
                  <p className="text-gray-400 text-sm">Total Bets</p>
                  <p className="text-xl font-bold text-white">
                    {selectedRound.round.totalBets}
                  </p>
                </div>
                <div className="bg-gray-800 rounded-lg p-3">
                  <p className="text-gray-400 text-sm">Bet Amount</p>
                  <p className="text-xl font-bold text-white font-mono">
                    KES {selectedRound.round.totalBetAmount.toFixed(2)}
                  </p>
                </div>
                <div className="bg-gray-800 rounded-lg p-3">
                  <p className="text-gray-400 text-sm">Total Payout</p>
                  <p className="text-xl font-bold text-accent font-mono">
                    KES {selectedRound.round.totalPayout.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="mb-4">
                <p className="text-gray-400 text-sm mb-1">Server Seed Hash</p>
                <p className="text-white font-mono text-xs break-all bg-gray-800 p-2 rounded">
                  {selectedRound.round.serverSeedHash}
                </p>
              </div>

              <div className="mb-4">
                <p className="text-gray-400 text-sm mb-1">Client Seed</p>
                <p className="text-white font-mono text-xs break-all bg-gray-800 p-2 rounded">
                  {selectedRound.round.clientSeed}
                </p>
              </div>

              <div className="mb-4">
                <p className="text-gray-400 text-sm mb-1">Nonce</p>
                <p className="text-white font-mono text-xs bg-gray-800 p-2 rounded">
                  {selectedRound.round.nonce}
                </p>
              </div>

              <h3 className="text-lg font-bold text-white mb-3">Bets</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-800">
                    <tr>
                      <th className="px-3 py-2 text-left text-gray-400 text-sm">User</th>
                      <th className="px-3 py-2 text-left text-gray-400 text-sm">Panel</th>
                      <th className="px-3 py-2 text-left text-gray-400 text-sm">Amount</th>
                      <th className="px-3 py-2 text-left text-gray-400 text-sm">Auto</th>
                      <th className="px-3 py-2 text-left text-gray-400 text-sm">Cashed</th>
                      <th className="px-3 py-2 text-left text-gray-400 text-sm">Win</th>
                      <th className="px-3 py-2 text-left text-gray-400 text-sm">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {selectedRound.bets.map((bet: any) => (
                      <tr key={bet.id} className="hover:bg-gray-800/50">
                        <td className="px-3 py-2 text-white">{bet.username}</td>
                        <td className="px-3 py-2 text-gray-400 capitalize">{bet.panel}</td>
                        <td className="px-3 py-2 text-white font-mono">
                          KES {bet.betAmount.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-gray-400 font-mono">
                          {bet.autoCashout ? `${bet.autoCashout.toFixed(2)}x` : '-'}
                        </td>
                        <td className="px-3 py-2 text-gray-400 font-mono">
                          {bet.cashedOutAt ? `${bet.cashedOutAt.toFixed(2)}x` : '-'}
                        </td>
                        <td className="px-3 py-2 font-mono">
                          {bet.cashoutAmount ? (
                            <span className="text-success">
                              KES {bet.cashoutAmount.toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium capitalize ${
                              bet.status === 'cashed_out'
                                ? 'bg-success/20 text-success'
                                : bet.status === 'crashed'
                                ? 'bg-danger/20 text-danger'
                                : 'bg-gray-700 text-gray-400'
                            }`}
                          >
                            {bet.status.replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminRounds;
