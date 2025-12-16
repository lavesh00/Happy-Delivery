-- Happy Delivery Database Schema for Supabase PostgreSQL
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable PostGIS for geolocation queries (optional - comment out if not available)
-- CREATE EXTENSION IF NOT EXISTS "postgis";

-- Users table (created first, foreign keys to deliveries added later)
-- Note: id must match auth.users.id exactly (no DEFAULT, set by trigger)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  current_location_lat DECIMAL(10, 8),
  current_location_lng DECIMAL(11, 8),
  is_available BOOLEAN DEFAULT false,
  active_delivery_id UUID, -- Foreign key added after deliveries table is created
  active_sender_id UUID, -- Foreign key added after deliveries table is created
  reward_points INTEGER DEFAULT 0,
  total_deliveries INTEGER DEFAULT 0,
  total_requests INTEGER DEFAULT 0,
  rating DECIMAL(3, 2) DEFAULT 0.00,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Deliveries table
CREATE TABLE IF NOT EXISTS deliveries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  delivery_partner_id UUID REFERENCES users(id) ON DELETE SET NULL,
  item_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  delivery_amount DECIMAL(10, 2) NOT NULL,
  time_limit INTEGER NOT NULL, -- in minutes
  source_lat DECIMAL(10, 8) NOT NULL,
  source_lng DECIMAL(11, 8) NOT NULL,
  source_address TEXT NOT NULL,
  destination_lat DECIMAL(10, 8) NOT NULL,
  destination_lng DECIMAL(11, 8) NOT NULL,
  destination_address TEXT NOT NULL,
  distance DECIMAL(10, 2), -- in km
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'picked_up', 'in_transit', 'delivered', 'cancelled', 'disputed')),
  item_photo_url TEXT,
  delivery_photo_url TEXT,
  item_verified BOOLEAN DEFAULT false,
  item_verified_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  cancelled_at TIMESTAMP WITH TIME ZONE,
  cancelled_by UUID REFERENCES users(id) ON DELETE SET NULL,
  cancellation_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Chats table
CREATE TABLE IF NOT EXISTS chats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  delivery_id UUID NOT NULL REFERENCES deliveries(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  delivery_partner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  agreed_amount DECIMAL(10, 2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(delivery_id)
);

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_system BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  delivery_id UUID REFERENCES deliveries(id) ON DELETE CASCADE,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Rewards table
CREATE TABLE IF NOT EXISTS rewards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  points INTEGER NOT NULL,
  reason TEXT NOT NULL,
  delivery_id UUID REFERENCES deliveries(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_is_available ON users(is_available);
CREATE INDEX IF NOT EXISTS idx_deliveries_sender_id ON deliveries(sender_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_partner_id ON deliveries(delivery_partner_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_status ON deliveries(status);
-- Spatial index (requires PostGIS - comment out if PostGIS is not enabled)
-- CREATE INDEX IF NOT EXISTS idx_deliveries_location ON deliveries USING GIST (point(source_lng, source_lat));
CREATE INDEX IF NOT EXISTS idx_chats_delivery_id ON chats(delivery_id);
CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON messages(chat_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);

-- Row Level Security (RLS) Policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE rewards ENABLE ROW LEVEL SECURITY;

-- Users policies (drop if exists to avoid errors on re-run)
DROP POLICY IF EXISTS "Users can view own profile" ON users;
CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON users;
CREATE POLICY "Users can insert own profile" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON users;
CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Deliveries policies (drop if exists to avoid errors on re-run)
DROP POLICY IF EXISTS "Users can view own deliveries" ON deliveries;
CREATE POLICY "Users can view own deliveries" ON deliveries
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = delivery_partner_id);

DROP POLICY IF EXISTS "Users can create deliveries" ON deliveries;
CREATE POLICY "Users can create deliveries" ON deliveries
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "Users can update own deliveries" ON deliveries;
CREATE POLICY "Users can update own deliveries" ON deliveries
  FOR UPDATE USING (auth.uid() = sender_id OR auth.uid() = delivery_partner_id);

-- Chats policies (drop if exists to avoid errors on re-run)
DROP POLICY IF EXISTS "Users can view own chats" ON chats;
CREATE POLICY "Users can view own chats" ON chats
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = delivery_partner_id);

DROP POLICY IF EXISTS "Users can create chats" ON chats;
CREATE POLICY "Users can create chats" ON chats
  FOR INSERT WITH CHECK (auth.uid() = sender_id OR auth.uid() = delivery_partner_id);

-- Messages policies (drop if exists to avoid errors on re-run)
DROP POLICY IF EXISTS "Users can view messages in own chats" ON messages;
CREATE POLICY "Users can view messages in own chats" ON messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM chats
      WHERE chats.id = messages.chat_id
      AND (chats.sender_id = auth.uid() OR chats.delivery_partner_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can send messages in own chats" ON messages;
CREATE POLICY "Users can send messages in own chats" ON messages
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM chats
      WHERE chats.id = messages.chat_id
      AND (chats.sender_id = auth.uid() OR chats.delivery_partner_id = auth.uid())
    )
    AND auth.uid() = sender_id
  );

-- Notifications policies (drop if exists to avoid errors on re-run)
DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
CREATE POLICY "Users can view own notifications" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON notifications;
CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- Rewards policies (drop if exists to avoid errors on re-run)
DROP POLICY IF EXISTS "Users can view own rewards" ON rewards;
CREATE POLICY "Users can view own rewards" ON rewards
  FOR SELECT USING (auth.uid() = user_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Function to automatically create user profile when auth user is created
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
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission on the function
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres, anon, authenticated, service_role;

-- Trigger to create user profile on auth user creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Triggers to auto-update updated_at (drop if exists to avoid errors on re-run)
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_deliveries_updated_at ON deliveries;
CREATE TRIGGER update_deliveries_updated_at BEFORE UPDATE ON deliveries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_chats_updated_at ON chats;
CREATE TRIGGER update_chats_updated_at BEFORE UPDATE ON chats
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Add foreign key constraints to users table (after deliveries table exists)
-- Drop if exists to avoid errors on re-run
ALTER TABLE users
  DROP CONSTRAINT IF EXISTS fk_users_active_delivery_id;

ALTER TABLE users
  ADD CONSTRAINT fk_users_active_delivery_id 
  FOREIGN KEY (active_delivery_id) REFERENCES deliveries(id) ON DELETE SET NULL;

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS fk_users_active_sender_id;

ALTER TABLE users
  ADD CONSTRAINT fk_users_active_sender_id 
  FOREIGN KEY (active_sender_id) REFERENCES deliveries(id) ON DELETE SET NULL;

-- Storage Bucket Setup (Run in Supabase Dashboard → Storage)
-- 1. Go to Storage in Supabase Dashboard
-- 2. Click "Create a new bucket"
-- 3. Name: delivery-images
-- 4. Public bucket: YES (so images can be accessed via URL)
-- 5. File size limit: 5MB (or as needed)
-- 6. Allowed MIME types: image/jpeg, image/png, image/jpg, image/webp
-- 7. Click "Create bucket"
--
-- Storage Policies (Run in SQL Editor after creating bucket):
-- Allow authenticated users to upload (drop if exists to avoid errors on re-run)
DROP POLICY IF EXISTS "Users can upload delivery images" ON storage.objects;
CREATE POLICY "Users can upload delivery images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'delivery-images' AND
    auth.role() = 'authenticated'
  );

-- Allow public read access (drop if exists to avoid errors on re-run)
DROP POLICY IF EXISTS "Public can view delivery images" ON storage.objects;
CREATE POLICY "Public can view delivery images" ON storage.objects
  FOR SELECT USING (bucket_id = 'delivery-images');

