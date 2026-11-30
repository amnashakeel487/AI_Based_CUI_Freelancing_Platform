/**
 * Authentication service for Supabase Auth and backend integration.
 */
import { supabase } from '../lib/supabase'
import { get, post } from './api'

/**
 * Validate email domain before registration.
 * Calls backend to check if email is from allowed domain.
 */
export async function validateEmail(email, role = 'freelancer') {
  try {
    const response = await post('/auth/validate-registration', { email, role })
    return response
  } catch (error) {
    console.error('Email validation error:', error)
    throw error
  }
}

/**
 * Sign up a new user.
 * Validates email domain (for freelancers), then creates Supabase Auth account.
 * Profile rows are created via completeRegistration() after email verification.
 */
export async function signUp({ email, password, full_name, phone, role, client_type, organization_name }) {
  // Validate email against backend policy (clients: any valid email; freelancers: COMSATS domain)
  const validation = await validateEmail(email, role)
  if (!validation.valid) {
    throw new Error(validation.message)
  }

  const metadata = { full_name, phone, role }
  if (client_type) metadata.client_type = client_type
  if (organization_name) metadata.organization_name = organization_name

  // Sign up with Supabase Auth – stores metadata for use after verification
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: metadata,
    },
  })

  if (error) throw error
  return data
}

/**
 * Create the profiles / freelancer_profiles rows in the database.
 *
 * Called ONCE, immediately after the user has a live session (after OTP verify
 * or after clicking the magic link).  Safe to call again — the backend endpoint
 * is idempotent.
 *
 * @param {{ role: string, full_name: string, phone?: string }} meta
 */
export async function completeRegistration({
  role,
  full_name,
  phone,
  client_type,
  organization_name,
  bio,
  preferred_categories,
}) {
  const payload = {
    role,
    full_name,
    phone: phone || null,
  }
  if (client_type !== undefined) payload.client_type = client_type || null
  if (organization_name !== undefined) payload.organization_name = organization_name || null
  if (bio !== undefined) payload.bio = bio || null
  if (preferred_categories !== undefined) payload.preferred_categories = preferred_categories
  return post('/auth/register-complete', payload)
}

/**
 * Sign in with email and password.
 */
export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) throw error
  return data
}

/**
 * Sign out current user.
 */
export async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

/**
 * Get current user profile from backend (/auth/me).
 * Returns role, approval_status, onboarding_complete, etc.
 */
export async function getCurrentUser() {
  const profile = await get('/auth/me')
  return profile
}

/**
 * Verify email with a 6-digit OTP code sent by Supabase.
 * After success, a session is active and completeRegistration() must be called.
 */
export async function verifyEmail(email, token) {
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: 'signup',
  })

  if (error) throw error
  return data
}

/**
 * Send password reset email.
 */
export async function resetPasswordRequest(email) {
  const cleanEmail = email.trim()
  const { data, error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: `${window.location.origin}/reset-password`,
  })

  if (error) {
    if (error.message?.toLowerCase().includes('error sending recovery email')) {
      throw new Error(
        'Could not send recovery email. Please check Supabase SMTP / Redirect URL configuration or wait a few minutes if rate-limited.'
      )
    }
    throw error
  }
  return data
}

/**
 * Update password (within an active recovery session).
 */
export async function updatePassword(newPassword) {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  })

  if (error) throw error
  return data
}

/**
 * Get the current Supabase session.
 */
export async function getSession() {
  const { data: { session }, error } = await supabase.auth.getSession()
  if (error) throw error
  return session
}

/**
 * Refresh the current session token.
 */
export async function refreshSession() {
  const { data: { session }, error } = await supabase.auth.refreshSession()
  if (error) throw error
  return session
}
