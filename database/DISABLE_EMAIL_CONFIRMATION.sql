-- Disable Email Confirmation in Supabase
-- Run this in Supabase SQL Editor to allow users to login without email confirmation
-- This is useful for development/testing

-- Option 1: Disable email confirmation via SQL (if supported)
-- Note: This might need to be done in Supabase Dashboard instead

-- Option 2: Go to Supabase Dashboard → Authentication → Settings
-- Under "Email Auth", disable "Confirm email"
-- Or set "Enable email confirmations" to OFF

-- For now, we'll handle it in the frontend by showing a helpful message
-- But you should disable it in Dashboard for easier testing

-- To disable via Dashboard:
-- 1. Go to Supabase Dashboard
-- 2. Click "Authentication" in sidebar
-- 3. Click "Settings" tab
-- 4. Under "Email Auth" section
-- 5. Turn OFF "Enable email confirmations"
-- 6. Save changes

-- This will allow users to login immediately after signup without email confirmation

