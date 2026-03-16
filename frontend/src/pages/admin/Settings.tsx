import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { toast } from 'react-toastify';

interface Settings {
  [key: string]: {
    value: string;
    description: string;
  };
}

const AdminSettings: React.FC = () => {
  const [settings, setSettings] = useState<Settings>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [editedSettings, setEditedSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await adminAPI.getSettings();
      setSettings(response.data.data);
      setIsLoading(false);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch settings');
      setIsLoading(false);
    }
  };

  const handleChange = (key: string, value: string) => {
    setEditedSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSave = async () => {
    if (Object.keys(editedSettings).length === 0) {
      toast.info('No changes to save');
      return;
    }

    setIsSaving(true);
    try {
      await adminAPI.updateSettings(editedSettings);
      toast.success('Settings saved successfully');
      setEditedSettings({});
      fetchSettings();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const formatKey = (key: string) => {
    return key
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-dark p-4 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  const depositWithdrawalSettings = [
    'min_deposit',
    'max_deposit',
    'min_withdrawal',
    'max_withdrawal',
  ];

  const betSettings = ['min_bet', 'max_bet', 'house_edge'];

  const mpesaSettings = [
    'mpesa_paybill',
    'mpesa_consumer_key',
    'mpesa_consumer_secret',
    'mpesa_passkey',
    'mpesa_shortcode',
  ];

  return (
    <div className="min-h-screen bg-dark p-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-6">Settings</h1>

        {/* Deposit & Withdrawal Settings */}
        <div className="card p-6 mb-6">
          <h2 className="text-xl font-bold text-white mb-4">Deposit & Withdrawal</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {depositWithdrawalSettings.map((key) => (
              <div key={key}>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  {formatKey(key)} (KES)
                </label>
                <input
                  type="number"
                  value={editedSettings[key] ?? settings[key]?.value ?? ''}
                  onChange={(e) => handleChange(key, e.target.value)}
                  className="input-field"
                />
                <p className="text-gray-500 text-xs mt-1">
                  {settings[key]?.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Bet Settings */}
        <div className="card p-6 mb-6">
          <h2 className="text-xl font-bold text-white mb-4">Game Settings</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {betSettings.map((key) => (
              <div key={key}>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  {formatKey(key)}
                  {key === 'house_edge' && ' (%)'}
                  {(key === 'min_bet' || key === 'max_bet') && ' (KES)'}
                </label>
                <input
                  type="number"
                  value={editedSettings[key] ?? settings[key]?.value ?? ''}
                  onChange={(e) => handleChange(key, e.target.value)}
                  className="input-field"
                  step={key === 'house_edge' ? '0.1' : '1'}
                />
                <p className="text-gray-500 text-xs mt-1">
                  {settings[key]?.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* M-Pesa Settings */}
        <div className="card p-6 mb-6">
          <h2 className="text-xl font-bold text-white mb-4">M-Pesa Configuration</h2>
          <div className="space-y-4">
            {mpesaSettings.map((key) => (
              <div key={key}>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  {formatKey(key)}
                </label>
                {key === 'mpesa_consumer_secret' || key === 'mpesa_passkey' ? (
                  <input
                    type="password"
                    value={editedSettings[key] ?? settings[key]?.value ?? ''}
                    onChange={(e) => handleChange(key, e.target.value)}
                    className="input-field"
                    placeholder="Enter value"
                  />
                ) : (
                  <input
                    type="text"
                    value={editedSettings[key] ?? settings[key]?.value ?? ''}
                    onChange={(e) => handleChange(key, e.target.value)}
                    className="input-field"
                    placeholder="Enter value"
                  />
                )}
                <p className="text-gray-500 text-xs mt-1">
                  {settings[key]?.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={isSaving || Object.keys(editedSettings).length === 0}
            className="btn-primary disabled:opacity-50"
          >
            {isSaving ? (
              <span className="flex items-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Saving...
              </span>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
