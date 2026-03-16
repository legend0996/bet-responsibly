import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinks = [
    { path: '/', label: 'Game', icon: '🎮' },
    { path: '/deposit', label: 'Deposit', icon: '💰' },
    { path: '/withdraw', label: 'Withdraw', icon: '💸' },
    { path: '/transactions', label: 'History', icon: '📊' },
    { path: '/profile', label: 'Profile', icon: '👤' },
  ];

  const adminLinks = [
    { path: '/admin', label: 'Dashboard', icon: '📈' },
    { path: '/admin/users', label: 'Users', icon: '👥' },
    { path: '/admin/rounds', label: 'Rounds', icon: '🎲' },
    { path: '/admin/transactions', label: 'Transactions', icon: '💳' },
    { path: '/admin/settings', label: 'Settings', icon: '⚙️' },
  ];

  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <nav className="bg-secondary-dark border-b border-gray-700 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">B</span>
            </div>
            <span className="text-white font-bold text-xl hidden sm:block">
              Bet Responsibility
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            {!isAdminRoute ? (
              navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    location.pathname === link.path
                      ? 'bg-primary text-white'
                      : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                  }`}
                >
                  <span className="mr-1">{link.icon}</span>
                  {link.label}
                </Link>
              ))
            ) : (
              user?.isAdmin &&
              adminLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    location.pathname === link.path
                      ? 'bg-primary text-white'
                      : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                  }`}
                >
                  <span className="mr-1">{link.icon}</span>
                  {link.label}
                </Link>
              ))
            )}
          </div>

          {/* User Info & Logout */}
          <div className="hidden md:flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="text-right">
                <p className="text-white font-medium text-sm">{user?.username}</p>
                <p className="text-primary text-xs font-mono">
                  KES {user?.balance.toFixed(2)}
                </p>
              </div>
            </div>

            {user?.isAdmin && !isAdminRoute && (
              <Link
                to="/admin"
                className="bg-accent hover:bg-accent-dark text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                Admin
              </Link>
            )}

            {user?.isAdmin && isAdminRoute && (
              <Link
                to="/"
                className="bg-secondary hover:bg-secondary-light text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                Game
              </Link>
            )}

            <button
              onClick={handleLogout}
              className="bg-danger hover:bg-danger-dark text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              Logout
            </button>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-gray-300 hover:text-white p-2"
            >
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                {isMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-secondary-dark border-t border-gray-700">
          <div className="px-2 pt-2 pb-3 space-y-1">
            <div className="px-3 py-2 border-b border-gray-700 mb-2">
              <p className="text-white font-medium">{user?.username}</p>
              <p className="text-primary font-mono">
                KES {user?.balance.toFixed(2)}
              </p>
            </div>

            {!isAdminRoute
              ? navLinks.map((link) => (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setIsMenuOpen(false)}
                    className={`block px-3 py-2 rounded-lg text-base font-medium ${
                      location.pathname === link.path
                        ? 'bg-primary text-white'
                        : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                    }`}
                  >
                    <span className="mr-2">{link.icon}</span>
                    {link.label}
                  </Link>
                ))
              : user?.isAdmin &&
                adminLinks.map((link) => (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setIsMenuOpen(false)}
                    className={`block px-3 py-2 rounded-lg text-base font-medium ${
                      location.pathname === link.path
                        ? 'bg-primary text-white'
                        : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                    }`}
                  >
                    <span className="mr-2">{link.icon}</span>
                    {link.label}
                  </Link>
                ))}

            {user?.isAdmin && !isAdminRoute && (
              <Link
                to="/admin"
                onClick={() => setIsMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-base font-medium text-accent hover:bg-gray-700"
              >
                <span className="mr-2">⚙️</span>
                Admin Panel
              </Link>
            )}

            {user?.isAdmin && isAdminRoute && (
              <Link
                to="/"
                onClick={() => setIsMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-base font-medium text-gray-300 hover:bg-gray-700 hover:text-white"
              >
                <span className="mr-2">🎮</span>
                Back to Game
              </Link>
            )}

            <button
              onClick={() => {
                setIsMenuOpen(false);
                handleLogout();
              }}
              className="block w-full text-left px-3 py-2 rounded-lg text-base font-medium text-danger hover:bg-gray-700"
            >
              <span className="mr-2">🚪</span>
              Logout
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
