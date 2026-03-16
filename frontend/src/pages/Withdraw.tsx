import React, { useState } from 'react';
import { paymentAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const Withdraw: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState(user?.phone || '');
  const [amount, setAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const formatPhone = (phone: string) => {
    let cleaned = phone.replace(/\D/g, '');
    if (cleaned.startsWith('0')) {
      cleaned = '254' + cleaned.substring(1);
    }
    if (!cleaned.startsWith('254')) {
      cleaned = '254' + cleaned;
    }
    return cleaned;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!phoneNumber || !amount) {
      toast.error('Please enter phone number and amount');
      return;
    }

    const formattedPhone = formatPhone(phoneNumber);
    if (formattedPhone.length !== 12) {
      toast.error('Please enter a valid phone number');
      return;
    }

    const numAmount = parseFloat(amount);
    if (numAmount < 50 || numAmount > 50000) {
      toast.error('Amount must be between 50 and 50,000 KES');
      return;
    }

    if (user && numAmount > user.balance) {
      toast.error('Insufficient balance');
      return;
    }

    setIsLoading(true);

    try {
      await paymentAPI.initiateWithdrawal({
        phoneNumber: formattedPhone,
        amount: numAmount,
      });

      toast.success('Withdrawal request submitted successfully');
      refreshUser();
      setAmount('');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to initiate withdrawal');
    } finally {
      setIsLoading(false);
    }
  };

  const quickAmounts = [100, 200, 500, 1000, 2000, 5000];

  const setMaxAmount = () => {
    if (user) {
      setAmount(Math.min(user.balance, 50000).toString());
    }
  };

  return (
    <div className="min-h-screen bg-dark p-4">
      <div className="max-w-md mx-auto">
        <h1 className="text-3xl font-bold text-white mb-6">Withdraw</h1>

        {/* Balance Card */}
        <div className="card p-4 mb-4">
          <p className="text-gray-400 text-sm">Available Balance</p>
          <p className="text-3xl font-bold text-primary font-mono">
            KES {user?.balance.toFixed(2)}
          </p>
        </div>

        <div className="card p-6">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-white mb-2">M-Pesa Withdrawal</h2>
            <p className="text-gray-400 text-sm">
              Withdraw funds to your M-Pesa registered phone number.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="input-field"
                placeholder="07XX XXX XXX"
                required
              />
              <p className="text-gray-500 text-xs mt-1">
                M-Pesa number to receive funds
              </p>
            </div>

            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                Amount (KES)
              </label>
              <div className="flex space-x-2">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="flex-1 input-field"
                  placeholder="Enter amount"
                  min="50"
                  max="50000"
                  required
                />
                <button
                  type="button"
                  onClick={setMaxAmount}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white text-sm"
                >
                  Max
                </button>
              </div>
              <p className="text-gray-500 text-xs mt-1">
                Min: 50 KES, Max: 50,000 KES
              </p>
            </div>

            <div>
              <label className="block text-gray-400 text-sm mb-2">Quick Select</label>
              <div className="flex flex-wrap gap-2">
                {quickAmounts.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmount(amt.toString())}
                    className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-sm text-white"
                  >
                    {amt}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-gray-800 rounded-lg p-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-400">Withdrawal Amount</span>
                <span className="text-white">KES {amount || '0.00'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Balance After</span>
                <span className="text-white">
                  KES {Math.max(0, (user?.balance || 0) - (parseFloat(amount) || 0)).toFixed(2)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !amount || parseFloat(amount) > (user?.balance || 0)}
              className="w-full btn-primary disabled:opacity-50"
            >
              {isLoading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </span>
              ) : (
                'Withdraw'
              )}
            </button>
          </form>
        </div>

        {/* Instructions */}
        <div className="card p-6 mt-4">
          <h3 className="text-lg font-bold text-white mb-3">Withdrawal Information</h3>
          <ul className="space-y-2 text-gray-400 text-sm">
            <li className="flex items-start">
              <span className="text-primary mr-2">•</span>
              Minimum withdrawal: 50 KES
            </li>
            <li className="flex items-start">
              <span className="text-primary mr-2">•</span>
              Maximum withdrawal: 50,000 KES per transaction
            </li>
            <li className="flex items-start">
              <span className="text-primary mr-2">•</span>
              Withdrawals are processed instantly
            </li>
            <li className="flex items-start">
              <span className="text-primary mr-2">•</span>
              Ensure your M-Pesa number is correct
            </li>
            <li className="flex items-start">
              <span className="text-primary mr-2">•</span>
              Contact support if you encounter any issues
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Withdraw;
