import React, { useState } from 'react';
import { ArrowLeft, Edit2, CheckCircle, Clock, XCircle, LogOut, FileText, Shield } from 'lucide-react';
import { User } from '../App';
import { Button } from './ui/Button';
import { Input } from './ui/Input';

interface ProfileScreenProps {
  user: User | null;
  onBack: () => void;
  onLogout: () => void;
  onUpdateProfile: (updates: Partial<User>) => void;
}

export function ProfileScreen({ user, onBack, onLogout, onUpdateProfile }: ProfileScreenProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedPseudonym, setEditedPseudonym] = useState(user?.pseudonym || '');

  if (!user) return null;

  const handleSave = () => {
    onUpdateProfile({ pseudonym: editedPseudonym });
    setIsEditing(false);
  };

  const getVerificationStatusIcon = () => {
    switch (user.verificationStatus) {
      case 'Verified':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'Pending':
        return <Clock className="w-5 h-5 text-amber-600" />;
      case 'Rejected':
        return <XCircle className="w-5 h-5 text-red-600" />;
    }
  };

  const getVerificationStatusColor = () => {
    switch (user.verificationStatus) {
      case 'Verified':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'Pending':
        return 'bg-amber-50 border-amber-200 text-amber-800';
      case 'Rejected':
        return 'bg-red-50 border-red-200 text-red-800';
    }
  };

  return (
    <div className="min-h-full bg-gradient-to-b from-indigo-50/30 to-white">
      {/* Header */}
      <div className="px-6 pt-8 pb-4 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center space-x-4">
          <button
            onClick={onBack}
            className="text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h2 className="text-gray-900">Profile & Settings</h2>
        </div>
      </div>

      <div className="px-6 py-6 space-y-6">
        {/* Profile Card */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-24 h-24 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-full flex items-center justify-center shadow-lg mb-4">
              <span className="text-5xl">{user.avatar}</span>
            </div>
            
            {isEditing ? (
              <div className="w-full space-y-3">
                <Input
                  type="text"
                  value={editedPseudonym}
                  onChange={(e) => setEditedPseudonym(e.target.value)}
                  placeholder="Pseudonym"
                />
                <div className="flex space-x-2">
                  <Button variant="primary" onClick={handleSave}>
                    Save
                  </Button>
                  <Button variant="outline" onClick={() => setIsEditing(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <h2 className="text-gray-900 mb-1">{user.pseudonym}</h2>
                <p className="text-gray-500 mb-4">{user.systemHandle}</p>
                <button
                  onClick={() => setIsEditing(true)}
                  className="text-indigo-600 hover:text-indigo-700 flex items-center space-x-1"
                >
                  <Edit2 className="w-4 h-4" />
                  <span>Edit Pseudonym</span>
                </button>
              </>
            )}
          </div>

          {/* Verification Status */}
          <div className={`border rounded-2xl p-4 flex items-start space-x-3 ${getVerificationStatusColor()}`}>
            {getVerificationStatusIcon()}
            <div className="flex-1">
              <p className="mb-1">
                <strong>Verification Status: {user.verificationStatus}</strong>
              </p>
              {user.verificationStatus === 'Pending' && (
                <p>Your account is being reviewed. You can browse but posting may be limited.</p>
              )}
              {user.verificationStatus === 'Verified' && (
                <p>Your account has been verified as a Bauan T.I.H.S. student.</p>
              )}
              {user.verificationStatus === 'Rejected' && (
                <p>Your verification was not approved. Please contact support.</p>
              )}
            </div>
          </div>
        </div>

        {/* Account Info */}
        <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-4">
          <h3 className="text-gray-900">Account Information</h3>
          
          <div>
            <p className="text-gray-500">Email</p>
            <p className="text-gray-900">{user.email}</p>
          </div>

          <div>
            <p className="text-gray-500">Student ID</p>
            <p className="text-gray-900">{user.studentId}</p>
          </div>

          <div>
            <p className="text-gray-500">Member Since</p>
            <p className="text-gray-900">
              {new Date(user.createdAt).toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>

          <div className="pt-4 border-t border-gray-200">
            <p className="text-gray-500 flex items-center">
              <Shield className="w-4 h-4 mr-2" />
              Your real identity is protected and never shown to other students
            </p>
          </div>
        </div>

        {/* Links */}
        <div className="space-y-3">
          <button className="w-full bg-white rounded-2xl border border-gray-200 hover:border-indigo-300 transition-all p-4 text-left flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <FileText className="w-5 h-5 text-gray-600" />
              <span className="text-gray-900">Terms of Service</span>
            </div>
            <span className="text-gray-400">→</span>
          </button>

          <button className="w-full bg-white rounded-2xl border border-gray-200 hover:border-indigo-300 transition-all p-4 text-left flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Shield className="w-5 h-5 text-gray-600" />
              <span className="text-gray-900">Privacy Policy</span>
            </div>
            <span className="text-gray-400">→</span>
          </button>
        </div>

        {/* Logout Button */}
        <div className="pt-4">
          <Button
            variant="outline"
            fullWidth
            onClick={onLogout}
            className="text-red-600 border-red-300 hover:bg-red-50"
          >
            <LogOut className="w-5 h-5 mr-2" />
            Log Out
          </Button>
        </div>
      </div>
    </div>
  );
}
