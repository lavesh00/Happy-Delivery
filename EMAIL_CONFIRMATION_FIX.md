# Fix Email Confirmation Issue

## Problem
Supabase requires email confirmation by default. Users cannot login until they confirm their email.

## Solution: Disable Email Confirmation (Recommended for Development)

### Step 1: Go to Supabase Dashboard
1. Open your Supabase project dashboard
2. Click **"Authentication"** in the left sidebar
3. Click **"Settings"** tab

### Step 2: Disable Email Confirmation
1. Scroll down to **"Email Auth"** section
2. Find **"Enable email confirmations"**
3. **Turn it OFF** (toggle to disabled)
4. Click **"Save"**

### Step 3: Test
1. Try signing up with a new account
2. You should be able to login immediately without email confirmation

## Alternative: Keep Email Confirmation Enabled

If you want to keep email confirmation:
1. Users must check their email after signup
2. Click the confirmation link in the email
3. Then they can login

The app will show a helpful error message: "Please check your email and click the confirmation link before logging in."

## For Existing Users

If you already have users who signed up but didn't confirm:
1. Go to **Authentication → Users** in Supabase Dashboard
2. Find the user
3. Click the three dots (⋮) next to their email
4. Click **"Confirm user"** to manually confirm them

## After Disabling Email Confirmation

Once disabled, all new signups will be automatically confirmed and can login immediately.

