// This file contains the seed user creation script
// Run this once to create test accounts in Supabase

import { supabase } from './client';

export const TEST_ACCOUNTS = [
  {
    email: 'sarah.chen@campus.test',
    password: 'CampusConnect2026!',
    pseudonym: 'nightowl_42',
    student_id: 'STU-2024-001',
    verification_status: 'Verified' as const,
  },
  {
    email: 'mike.johnson@campus.test',
    password: 'CampusConnect2026!',
    pseudonym: 'techgeek_99',
    student_id: 'STU-2024-002',
    verification_status: 'Verified' as const,
  },
  {
    email: 'emily.rodriguez@campus.test',
    password: 'CampusConnect2026!',
    pseudonym: 'bookworm_23',
    student_id: 'STU-2024-003',
    verification_status: 'Pending' as const,
  },
  {
    email: 'james.wilson@campus.test',
    password: 'CampusConnect2026!',
    pseudonym: 'athlete_07',
    student_id: 'STU-2024-004',
    verification_status: 'Verified' as const,
  },
  {
    email: 'lisa.park@campus.test',
    password: 'CampusConnect2026!',
    pseudonym: 'artlover_88',
    student_id: 'STU-2024-005',
    verification_status: 'Rejected' as const,
  },
];

export async function seedUsers() {
  console.log('🌱 Starting user seed...');
  
  const createdUsers = [];
  
  for (const account of TEST_ACCOUNTS) {
    try {
      // Sign up the user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: account.email,
        password: account.password,
        options: {
          data: {
            pseudonym: account.pseudonym,
          },
        },
      });

      if (authError) {
        console.error(`❌ Error creating ${account.email}:`, authError.message);
        continue;
      }

      if (authData.user) {
        console.log(`✅ Created auth user: ${account.email}`);

        // Create profile
        const { error: profileError } = await supabase
          .from('profiles')
          .insert({
            id: authData.user.id,
            email: account.email,
            pseudonym: account.pseudonym,
            student_id: account.student_id,
            verification_status: account.verification_status,
          });

        if (profileError) {
          console.error(`❌ Error creating profile for ${account.email}:`, profileError.message);
        } else {
          console.log(`✅ Created profile: ${account.pseudonym}`);
          createdUsers.push({
            id: authData.user.id,
            email: account.email,
            pseudonym: account.pseudonym,
          });
        }
      }
    } catch (error) {
      console.error(`❌ Unexpected error for ${account.email}:`, error);
    }
  }

  console.log('\n✨ User seeding complete!');
  console.log(`Created ${createdUsers.length} users:`, createdUsers);
  
  return createdUsers;
}

// Uncomment to run this seed function
// seedUsers();
