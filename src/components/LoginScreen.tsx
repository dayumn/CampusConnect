import React, { useState } from 'react';
import { Logo } from './ui/Logo';

interface LoginScreenProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onSignUp: () => void;
}

export function LoginScreen({ onLogin, onSignUp }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const validateEmail = (email: string) => {
    if (!email) {
      setEmailError('Email is required');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setEmailError('Please enter a valid email address');
      return false;
    }
    setEmailError('');
    return true;
  };

  const validatePassword = (password: string) => {
    if (!password) {
      setPasswordError('Password is required');
      return false;
    }
    if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      return false;
    }
    setPasswordError('');
    return true;
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    setError(''); // Clear general error when user types
    if (emailError) setEmailError(''); // Clear field error
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    setError(''); // Clear general error when user types
    if (passwordError) setPasswordError(''); // Clear field error
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Clear previous errors
    setError('');
    setEmailError('');
    setPasswordError('');

    // Validate fields
    const isEmailValid = validateEmail(email);
    const isPasswordValid = validatePassword(password);

    if (!isEmailValid || !isPasswordValid) {
      return;
    }

    setIsLoading(true);

    try {
      await onLogin(email, password);
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message || 'Failed to login. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const fillTestAccount = () => {
    setEmail('sarah.chen@campus.test');
    setPassword('CampusConnect2026!');
    setError('');
    setEmailError('');
    setPasswordError('');
  };

  return (
    <div className="h-full bg-white flex flex-col">
      {/* Header - Compact */}
      <div className="flex-shrink-0 px-6 pt-12 pb-6 text-center">
        <div className="flex justify-center mb-4">
          <Logo size={56} className="text-navy-900" />
        </div>
        <h1 className="text-navy-900 mb-1">Welcome Back</h1>
        <p className="text-gray-600 text-sm">Sign in to continue to Campus Connect</p>
      </div>

      {/* Form - Scrollable if needed */}
      <div className="flex-1 px-6 overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* General Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2">
              <span className="text-red-600 flex-shrink-0">⚠️</span>
              <p className="text-red-800 text-sm leading-snug">{error}</p>
            </div>
          )}

          {/* Email Field */}
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-navy-900 text-sm">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={handleEmailChange}
              onBlur={() => email && validateEmail(email)}
              className={`w-full px-4 py-3 rounded-xl border-2 transition-all ${
                emailError
                  ? 'border-red-300 bg-red-50 focus:border-red-500'
                  : 'border-gray-200 focus:border-navy-900'
              } focus:outline-none text-navy-900`}
              placeholder="your.email@campus.test"
              disabled={isLoading}
              autoComplete="email"
            />
            {emailError && (
              <p className="text-red-600 text-xs flex items-center gap-1">
                <span>⚠️</span> {emailError}
              </p>
            )}
          </div>

          {/* Password Field */}
          <div className="space-y-1.5">
            <label htmlFor="password" className="block text-navy-900 text-sm">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={handlePasswordChange}
                onBlur={() => password && validatePassword(password)}
                className={`w-full px-4 py-3 rounded-xl border-2 transition-all ${
                  passwordError
                    ? 'border-red-300 bg-red-50 focus:border-red-500'
                    : 'border-gray-200 focus:border-navy-900'
                } focus:outline-none text-navy-900 pr-12`}
                placeholder="Enter your password"
                disabled={isLoading}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-navy-900 transition-colors text-lg"
                disabled={isLoading}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? '👁️' : '👁️‍🗨️'}
              </button>
            </div>
            {passwordError && (
              <p className="text-red-600 text-xs flex items-center gap-1">
                <span>⚠️</span> {passwordError}
              </p>
            )}
          </div>

          {/* Login Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className={`w-full bg-navy-900 text-white py-3.5 rounded-xl transition-all ${
                isLoading
                  ? 'opacity-60 cursor-not-allowed'
                  : 'hover:bg-navy-800 active:scale-[0.98]'
              }`}
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  Signing In...
                </span>
              ) : (
                'Sign In'
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Footer */}
      <div className="flex-shrink-0 px-6 pb-8 pt-6 border-t border-gray-100">
        <div className="text-center">
          <p className="text-gray-600 text-sm mb-3">Don't have an account?</p>
          <button
            onClick={onSignUp}
            disabled={isLoading}
            className="text-navy-900 hover:text-navy-700 transition-colors disabled:opacity-60"
          >
            Create Account →
          </button>
        </div>
      </div>
    </div>
  );
}