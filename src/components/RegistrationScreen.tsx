import React, { useState } from 'react';
import { ArrowLeft, Upload, Camera, CheckCircle, AlertCircle } from 'lucide-react';
import { Logo } from './ui/Logo';
import { Input } from './ui/Input';
import { Button } from './ui/Button';

interface RegistrationScreenProps {
  onRegister: (data: any) => void;
  onBackToLogin: () => void;
}

export function RegistrationScreen({ onRegister, onBackToLogin }: RegistrationScreenProps) {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    studentId: '',
    pseudonym: '',
  });
  const [idFile, setIdFile] = useState<string | null>(null);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors({ ...errors, [field]: '' });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // In real app, would upload to server
      setIdFile(URL.createObjectURL(file));
      if (errors.idFile) {
        setErrors({ ...errors, idFile: '' });
      }
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) newErrors.fullName = 'Full name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Invalid email format';
    if (!formData.password) newErrors.password = 'Password is required';
    else if (formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    if (!formData.studentId.trim()) newErrors.studentId = 'Student ID is required';
    if (!formData.pseudonym.trim()) newErrors.pseudonym = 'Pseudonym is required';
    if (!idFile) newErrors.idFile = 'ID verification document is required';
    if (!agreedToTerms) newErrors.terms = 'You must agree to the terms and privacy policy';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onRegister({
        ...formData,
        verificationDocs: [idFile],
      });
    }
  };

  return (
    <div className="h-full bg-white overflow-y-auto">
      {/* Header */}
      <div className="px-6 pt-8 pb-4 flex items-center gap-4 sticky top-0 bg-white/95 backdrop-blur-sm z-10 border-b border-gray-100">
        <button
          onClick={onBackToLogin}
          className="text-gray-600 hover:text-gray-900 transition-colors"
          aria-label="Back to login"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div className="flex items-center gap-2">
          <Logo size={32} className="text-navy-900" />
          <span className="text-navy-900">Campus Connect</span>
        </div>
      </div>

      <div className="px-6 py-6">
        <div className="mb-6">
          <h1 className="text-navy-900 mb-1">Create Account</h1>
          <p className="text-gray-600 text-sm">
            Register as a verified student
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Full Name */}
          <div>
            <Input
              label="Full Name"
              type="text"
              value={formData.fullName}
              onChange={(e) => handleChange('fullName', e.target.value)}
              placeholder="Your complete name"
              error={errors.fullName}
            />
          </div>

          {/* Email */}
          <div>
            <Input
              label="Email Address"
              type="email"
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="your.email@example.com"
              error={errors.email}
            />
          </div>

          {/* Password */}
          <div>
            <Input
              label="Password"
              type="password"
              value={formData.password}
              onChange={(e) => handleChange('password', e.target.value)}
              placeholder="At least 6 characters"
              error={errors.password}
            />
          </div>

          {/* Confirm Password */}
          <div>
            <Input
              label="Confirm Password"
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => handleChange('confirmPassword', e.target.value)}
              placeholder="Re-enter your password"
              error={errors.confirmPassword}
            />
          </div>

          {/* Student ID */}
          <div>
            <Input
              label="Student ID Number"
              type="text"
              value={formData.studentId}
              onChange={(e) => handleChange('studentId', e.target.value)}
              placeholder="e.g., 2024-0001"
              error={errors.studentId}
            />
          </div>

          {/* Pseudonym */}
          <div>
            <Input
              label="Choose a Pseudonym"
              type="text"
              value={formData.pseudonym}
              onChange={(e) => handleChange('pseudonym', e.target.value)}
              placeholder="This will be your public display name"
              error={errors.pseudonym}
            />
            <p className="mt-1 text-gray-500">
              Other students will only see this name, not your real name.
            </p>
          </div>

          {/* ID Upload */}
          <div>
            <label className="block text-gray-700 mb-2">
              Student ID Verification
            </label>
            <div className={`border-2 border-dashed rounded-2xl p-6 text-center transition-colors ${
              idFile ? 'border-green-500 bg-green-50/50' : 'border-gray-300 hover:border-indigo-500'
            } ${errors.idFile ? 'border-red-500' : ''}`}>
              {idFile ? (
                <div className="space-y-3">
                  <CheckCircle className="w-12 h-12 text-green-500 mx-auto" />
                  <p className="text-green-700">ID document uploaded</p>
                  <button
                    type="button"
                    onClick={() => setIdFile(null)}
                    className="text-indigo-600 hover:text-indigo-700"
                  >
                    Change file
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <Upload className="w-12 h-12 text-gray-400 mx-auto" />
                  <div>
                    <label className="text-indigo-600 hover:text-indigo-700 cursor-pointer">
                      Upload photo of your Student ID
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                    <p className="text-gray-500 mt-1">or registration form</p>
                  </div>
                </div>
              )}
            </div>
            {errors.idFile && (
              <p className="mt-1 text-red-600 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.idFile}
              </p>
            )}
            <p className="mt-2 text-gray-500">
              <span className="inline-block mr-1">ℹ️</span>
              Used only to verify you are a student. Never shown to others.
            </p>
          </div>

          {/* Terms Agreement */}
          <div>
            <label className="flex items-start space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={agreedToTerms}
                onChange={(e) => {
                  setAgreedToTerms(e.target.checked);
                  if (errors.terms) setErrors({ ...errors, terms: '' });
                }}
                className="mt-1 w-5 h-5 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500"
              />
              <span className="text-gray-700">
                I agree to the{' '}
                <a href="#" className="text-indigo-600 hover:text-indigo-700">
                  Terms of Service
                </a>{' '}
                and{' '}
                <a href="#" className="text-indigo-600 hover:text-indigo-700">
                  Privacy Policy
                </a>
              </span>
            </label>
            {errors.terms && (
              <p className="mt-1 text-red-600 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.terms}
              </p>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-4">
            <Button type="submit" variant="primary" fullWidth>
              Create Account
            </Button>
          </div>

          {/* Back to Login */}
          <div className="text-center">
            <button
              type="button"
              onClick={onBackToLogin}
              className="text-gray-600 hover:text-gray-900"
            >
              Already have an account?{' '}
              <span className="text-indigo-600">Sign in</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}