import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Leaf, Menu, X, User, LogOut, LogIn } from 'lucide-react';
import { useAuthStore } from '../lib/store';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, token, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Dashboard', path: '/dashboard' },
    { name: 'CropScan', path: '/cropscan' },
    { name: 'Ask AI', path: '/ask-ai' },
    { name: 'Map', path: '/map' },
  ];

  const getNavLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      isActive
        ? 'bg-green-900 text-white font-semibold'
        : 'text-green-100 hover:bg-green-700 hover:text-white'
    }`;

  const getMobileNavLinkClass = ({ isActive }) =>
    `block px-3 py-2 rounded-md text-base font-medium transition-colors ${
      isActive
        ? 'bg-green-900 text-white font-semibold'
        : 'text-green-100 hover:bg-green-700 hover:text-white'
    }`;

  const displayName = user?.name || (user?.email ? user.email.split('@')[0] : 'Farmer');

  return (
    <nav className="bg-green-800 text-white shadow-md sticky top-0 z-[1100]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left Brand */}
          <Link
            to="/"
            className="flex items-center space-x-2 text-white font-bold text-xl tracking-wide hover:opacity-95 transition-opacity"
          >
            <div className="p-1.5 bg-green-700 rounded-lg shadow-sm flex items-center justify-center">
              <Leaf className="w-6 h-6 text-green-200" />
            </div>
            <span>AgroGuide</span>
          </Link>

          {/* Center Links (Desktop) */}
          <div className="hidden md:flex items-center space-x-1 lg:space-x-4">
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                className={getNavLinkClass}
              >
                {link.name}
              </NavLink>
            ))}
          </div>

          {/* Right Section (Desktop) */}
          <div className="hidden md:flex items-center space-x-4">
            {token ? (
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2 bg-green-900/60 border border-green-700 px-3 py-1.5 rounded-full text-xs font-medium text-green-100">
                  <User className="w-3.5 h-3.5 text-green-300" />
                  <span className="max-w-[120px] truncate">{displayName}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-1.5 bg-green-700 hover:bg-green-600 px-3 py-1.5 rounded-md text-sm font-medium transition-colors text-white shadow-sm"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="flex items-center space-x-1.5 bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors shadow-sm"
              >
                <LogIn className="w-4 h-4" />
                <span>Login</span>
              </Link>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              type="button"
              className="p-2 rounded-md text-green-100 hover:text-white hover:bg-green-700 focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-green-700 px-4 pt-3 pb-4 space-y-2 bg-green-800 shadow-xl">
          <div className="space-y-1">
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={getMobileNavLinkClass}
              >
                {link.name}
              </NavLink>
            ))}
          </div>

          <div className="pt-4 border-t border-green-700">
            {token ? (
              <div className="space-y-3">
                <div className="flex items-center space-x-2 text-green-100 text-sm px-2">
                  <User className="w-4 h-4 text-green-300" />
                  <span>Signed in as <strong className="text-white">{displayName}</strong></span>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center space-x-2 bg-green-700 hover:bg-green-600 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-500 text-white px-4 py-2.5 rounded-md text-sm font-medium transition-colors shadow-sm"
              >
                <LogIn className="w-4 h-4" />
                <span>Login</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
