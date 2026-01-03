import React from 'react';

export function SetupScreen() {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">🔍</div>
          <h1 className="text-navy-900 text-2xl mb-2">Campus Connect - Database Setup Required</h1>
          <p className="text-gray-600">Complete the database configuration to start using the app</p>
        </div>

        {/* Success Box */}
        <div className="bg-green-50 border-2 border-green-400 rounded-2xl p-6 mb-6">
          <div className="flex items-start gap-3">
            <span className="text-2xl">✅</span>
            <div>
              <h2 className="text-green-900 mb-2">Supabase Connected!</h2>
              <p className="text-green-800 text-sm">
                Your app is connected to Supabase project: <code className="bg-green-100 px-2 py-1 rounded text-xs">hvnhinpqvxhrazpdrsnu</code>
              </p>
            </div>
          </div>
        </div>

        {/* Alert Box */}
        <div className="bg-yellow-50 border-2 border-yellow-400 rounded-2xl p-6 mb-6">
          <div className="flex items-start gap-3">
            <span className="text-2xl">⚠️</span>
            <div>
              <h2 className="text-yellow-900 mb-2">Database tables not found</h2>
              <p className="text-yellow-800 text-sm">
                You need to run the database migration to create the required tables.
              </p>
            </div>
          </div>
        </div>

        {/* Setup Steps */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-navy-900 mb-4">Database Setup (3 steps)</h2>
          
          <div className="space-y-6">
            {/* Step 1 */}
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-navy-900 text-white rounded-full flex items-center justify-center text-sm">
                1
              </div>
              <div className="flex-1">
                <h3 className="text-navy-900 mb-2">Run Database Migration</h3>
                <ol className="text-sm text-gray-700 space-y-1 list-decimal list-inside">
                  <li>Open your Supabase dashboard</li>
                  <li>Go to <strong>SQL Editor</strong></li>
                  <li>Click <strong>New Query</strong></li>
                  <li>Copy the contents of <code className="bg-gray-100 px-2 py-1 rounded text-xs">/supabase/migrations/001_initial_schema.sql</code></li>
                  <li>Paste and click <strong>Run</strong></li>
                </ol>
                <a 
                  href="https://supabase.com/dashboard/project/hvnhinpqvxhrazpdrsnu/sql/new" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-block mt-2 text-blue-600 hover:text-blue-700 text-sm"
                >
                  Open SQL Editor →
                </a>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-navy-900 text-white rounded-full flex items-center justify-center text-sm">
                2
              </div>
              <div className="flex-1">
                <h3 className="text-navy-900 mb-2">Create Storage Bucket</h3>
                <ol className="text-sm text-gray-700 space-y-1 list-decimal list-inside">
                  <li>Go to <strong>Storage</strong> in Supabase dashboard</li>
                  <li>Click <strong>New Bucket</strong></li>
                  <li>Name: <code className="bg-gray-100 px-2 py-1 rounded text-xs">campus-connect-uploads</code></li>
                  <li>Set to <strong>Public</strong></li>
                  <li>Click <strong>Create Bucket</strong></li>
                </ol>
                <a 
                  href="https://supabase.com/dashboard/project/hvnhinpqvxhrazpdrsnu/storage/buckets" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-block mt-2 text-blue-600 hover:text-blue-700 text-sm"
                >
                  Open Storage →
                </a>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-navy-900 text-white rounded-full flex items-center justify-center text-sm">
                3
              </div>
              <div className="flex-1">
                <h3 className="text-navy-900 mb-2">Create Test User Accounts</h3>
                <p className="text-sm text-gray-700 mb-2">
                  Create these 5 test accounts in Supabase Auth:
                </p>
                <div className="bg-gray-900 text-gray-100 p-4 rounded-lg text-xs font-mono overflow-x-auto space-y-1">
                  <div>sarah.chen@campus.test / CampusConnect2026!</div>
                  <div>mike.johnson@campus.test / CampusConnect2026!</div>
                  <div>emily.rodriguez@campus.test / CampusConnect2026!</div>
                  <div>james.wilson@campus.test / CampusConnect2026!</div>
                  <div>lisa.park@campus.test / CampusConnect2026!</div>
                </div>
                <p className="text-sm text-gray-700 mt-3">
                  Then run <code className="bg-gray-100 px-2 py-1 rounded text-xs">/supabase/quick-setup.sql</code> to insert profiles.
                </p>
                <a 
                  href="https://supabase.com/dashboard/project/hvnhinpqvxhrazpdrsnu/auth/users" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-block mt-2 text-blue-600 hover:text-blue-700 text-sm"
                >
                  Open Auth Users →
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Refresh Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-6 mb-6">
          <h3 className="text-blue-900 mb-3">After Completing Setup</h3>
          <p className="text-blue-800 text-sm mb-3">
            Once you've completed all 3 steps above, refresh this page to start using Campus Connect!
          </p>
          <button 
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition-colors"
          >
            🔄 Refresh Page
          </button>
        </div>

        {/* Documentation Links */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-navy-900 mb-3">📚 Step-by-Step Guides</h3>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-gray-700">Complete Setup Instructions</span>
              <code className="text-xs bg-gray-100 px-2 py-1 rounded">SETUP_INSTRUCTIONS.md</code>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-gray-700">Test Account Details</span>
              <code className="text-xs bg-gray-100 px-2 py-1 rounded">TEST_ACCOUNTS.md</code>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-gray-700">Database Migration SQL</span>
              <code className="text-xs bg-gray-100 px-2 py-1 rounded">supabase/migrations/001_initial_schema.sql</code>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-gray-700">Quick Setup SQL (after users)</span>
              <code className="text-xs bg-gray-100 px-2 py-1 rounded">supabase/quick-setup.sql</code>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-sm text-gray-500">
          <p>Need detailed help? Open <strong>SETUP_INSTRUCTIONS.md</strong> in your project files.</p>
        </div>
      </div>
    </div>
  );
}