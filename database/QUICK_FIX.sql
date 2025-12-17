-- Quick Fix SQL - Run this in Supabase SQL Editor to fix all issues
-- This fixes: signup RLS, delivery creation RLS, and trigger permissions

-- 1. Fix users table - remove DEFAULT from id (must match auth.users.id exactly)
ALTER TABLE users ALTER COLUMN id DROP DEFAULT;

-- 2. Ensure INSERT policy exists for users
DROP POLICY IF EXISTS "Users can insert own profile" ON users;
CREATE POLICY "Users can insert own profile" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- 3. Ensure INSERT policy exists for deliveries  
DROP POLICY IF EXISTS "Users can create deliveries" ON deliveries;
CREATE POLICY "Users can create deliveries" ON deliveries
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- 4. Fix trigger function with proper permissions and conflict handling
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, phone, reward_points, total_deliveries, total_requests, rating)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    COALESCE(NEW.raw_user_meta_data->>'phone', NULL),
    0,
    0,
    0,
    0.00
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, users.full_name),
    phone = COALESCE(EXCLUDED.phone, users.phone);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres, anon, authenticated, service_role;

-- 5. Recreate trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. Verify policies exist
SELECT schemaname, tablename, policyname 
FROM pg_policies 
WHERE tablename IN ('users', 'deliveries')
ORDER BY tablename, policyname;


