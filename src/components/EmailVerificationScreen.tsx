import React, { useState } from 'react';
import { Mail, CheckCircle } from 'lucide-react';
import { Button } from './ui/Button';

interface EmailVerificationScreenProps {
  email: string;
  onVerified: () => void;
}

export function EmailVerificationScreen({ email, onVerified }: EmailVerificationScreenProps) {
  const [resent, setResent] = useState(false);

  const handleResend = () => {
    // In real app, would trigger email resend
    setResent(true);
    setTimeout(() => setResent(false), 3000);
  };

  return (
    <div className="min-h-full bg-gradient-to-b from-indigo-50/30 to-white flex flex-col items-center justify-center px-6">
      <div className="text-center space-y-6 max-w-md">
        {/* Icon */}
        <div className="inline-flex items-center justify-center w-24 h-24 bg-indigo-100 rounded-full">
          <Mail className="w-12 h-12 text-indigo-600" />
        </div>

        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-gray-900">Check Your Email</h1>
          <p className="text-gray-600">
            We've sent a verification link to
          </p>
          <p className="text-indigo-600">{email}</p>
        </div>

        {/* Instructions */}
        <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-4 text-left space-y-3">
          <div className="flex items-start space-x-3">
            <CheckCircle className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
            <p className="text-gray-700">
              Click the verification link in the email
            </p>
          </div>
          <div className="flex items-start space-x-3">
            <CheckCircle className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
            <p className="text-gray-700">
              Check your spam folder if you don't see it
            </p>
          </div>
          <div className="flex items-start space-x-3">
            <CheckCircle className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
            <p className="text-gray-700">
              Return here after clicking the link
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3 pt-4">
          {/* In a real app, this would check verification status */}
          <Button variant="primary" fullWidth onClick={onVerified}>
            I've Verified My Email
          </Button>

          <Button
            variant="outline"
            fullWidth
            onClick={handleResend}
            disabled={resent}
          >
            {resent ? 'Email Sent!' : 'Resend Verification Email'}
          </Button>
        </div>

        {/* Help Text */}
        <p className="text-gray-500 pt-4">
          Having trouble?{' '}
          <a href="#" className="text-indigo-600 hover:text-indigo-700">
            Contact support
          </a>
        </p>
      </div>
    </div>
  );
}
