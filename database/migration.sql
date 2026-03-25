-- Happy Delivery — Single Consolidated Migration
-- Idempotent: safe to re-run on an existing database.
-- Run this in your Supabase SQL Editor.

-- ============================================================
-- Extensions
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- Tables
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,                          -- must match auth.users.id (no DEFAULT)
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  current_location_lat DECIMAL(10, 8),
  current_location_lng DECIMAL(11, 8),
  is_available BOOLEAN DEFAULT false,
  active_delivery_id UUID,                      -- FK added below (circular ref)
  active_sender_id UUID,                        -- FK added below (circular ref)
  reward_points INTEGER DEFAULT 0,
  total_deliveries INTEGER DEFAULT 0,
  total_requests INTEGER DEFAULT 0,
  rating DECIMAL(3, 2) DEFAULT 0.00,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS deliveries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  delivery_partner_id UUID REFERENCES users(id) ON DELETE SET NULL,
  item_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  delivery_amount DECIMAL(10, 2) NOT NULL,
  time_limit INTEGER NOT NULL,                  -- minutes
  source_lat DECIMAL(10, 8) NOT NULL,
  source_lng DECIMAL(11, 8) NOT NULL,
  source_address TEXT NOT NULL,
  destination_lat DECIMAL(10, 8) NOT NULL,
  destination_lng DECIMAL(11, 8) NOT NULL,
  destination_address TEXT NOT NULL,
  distance DECIMAL(10, 2),                      -- km
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','accepted','picked_up','in_transit','delivered','completed','cancelled','disputed')),
  item_photo_url TEXT,
  delivery_photo_url TEXT,
  item_verified BOOLEAN DEFAULT false,
  item_verified_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  cancelled_at TIMESTAMP WITH TIME ZONE,
  cancelled_by UUID REFERENCES users(id) ON DELETE SET NULL,
  cancellation_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_system BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS rewards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  points INTEGER NOT NULL,
  reason TEXT NOT NULL,
  delivery_id UUID REFERENCES deliveries(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- Circular FK constraints (users ↔ deliveries)
-- ============================================================
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_users_active_delivery_id'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT fk_users_active_delivery_id
      FOREIGN KEY (active_delivery_id) REFERENCES deliveries(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_users_active_sender_id'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT fk_users_active_sender_id
      FOREIGN KEY (active_sender_id) REFERENCES deliveries(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Add completed_at if it doesn't exist (for databases created before this column)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deliveries' AND column_name = 'completed_at'
  ) THEN
    EXECUTE 'ALTER TABLE deliveries ADD COLUMN completed_at TIMESTAMP WITH TIME ZONE';
  END IF;
END $$;

-- Ensure status constraint includes 'completed'
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'deliveries_status_check' AND table_name = 'deliveries'
  ) THEN
    EXECUTE 'ALTER TABLE deliveries DROP CONSTRAINT deliveries_status_check';
    EXECUTE $x$ALTER TABLE deliveries ADD CONSTRAINT deliveries_status_check
      CHECK (status IN ('pending','accepted','picked_up','in_transit','delivered','completed','cancelled','disputed'))$x$;
  END IF;
END $$;

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_is_available ON users(is_available);
CREATE INDEX IF NOT EXISTS idx_deliveries_sender_id ON deliveries(sender_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_partner_id ON deliveries(delivery_partner_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_status ON deliveries(status);
CREATE INDEX IF NOT EXISTS idx_chats_delivery_id ON chats(delivery_id);
CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON messages(chat_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);

-- ============================================================
-- Row Level Security
-- ============================================================

-- Enable RLS on all tables (idempotent — no-op if already enabled)
DO $$ BEGIN
  EXECUTE 'ALTER TABLE users ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE chats ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE messages ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE notifications ENABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE rewards ENABLE ROW LEVEL SECURITY';
END $$;

-- Users
DROP POLICY IF EXISTS "Users can view own profile" ON users;
CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON users;
CREATE POLICY "Users can insert own profile" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON users;
CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Deliveries
DROP POLICY IF EXISTS "Users can view own deliveries" ON deliveries;
CREATE POLICY "Users can view own deliveries" ON deliveries
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = delivery_partner_id);

DROP POLICY IF EXISTS "Users can create deliveries" ON deliveries;
CREATE POLICY "Users can create deliveries" ON deliveries
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "Users can update own deliveries" ON deliveries;
CREATE POLICY "Users can update own deliveries" ON deliveries
  FOR UPDATE USING (auth.uid() = sender_id OR auth.uid() = delivery_partner_id);

-- Chats
DROP POLICY IF EXISTS "Users can view own chats" ON chats;
CREATE POLICY "Users can view own chats" ON chats
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = delivery_partner_id);

DROP POLICY IF EXISTS "Users can create chats" ON chats;
CREATE POLICY "Users can create chats" ON chats
  FOR INSERT WITH CHECK (auth.uid() = sender_id OR auth.uid() = delivery_partner_id);

DROP POLICY IF EXISTS "Users can update own chats" ON chats;
CREATE POLICY "Users can update own chats" ON chats
  FOR UPDATE USING (auth.uid() = sender_id OR auth.uid() = delivery_partner_id);

-- Messages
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

-- Notifications
DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
CREATE POLICY "Users can view own notifications" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON notifications;
CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- Rewards
DROP POLICY IF EXISTS "Users can view own rewards" ON rewards;
CREATE POLICY "Users can view own rewards" ON rewards
  FOR SELECT USING (auth.uid() = user_id);

-- ============================================================
-- Functions & Triggers
-- ============================================================

-- Auto-update updated_at on row modification
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auto-create user profile when auth user signs up
-- Uses ON CONFLICT DO UPDATE so a retry after partial failure fixes the row.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, phone, reward_points, total_deliveries, total_requests, rating)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    COALESCE(NEW.raw_user_meta_data->>'phone', NULL),
    0, 0, 0, 0.00
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, users.full_name),
    phone = COALESCE(EXCLUDED.phone, users.phone);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres, anon, authenticated, service_role;

-- Recreate triggers (idempotent via DROP IF EXISTS)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_deliveries_updated_at ON deliveries;
CREATE TRIGGER update_deliveries_updated_at BEFORE UPDATE ON deliveries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_chats_updated_at ON chats;
CREATE TRIGGER update_chats_updated_at BEFORE UPDATE ON chats
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- Storage Policies (Supabase Storage)
-- ============================================================
-- Note: Create the "delivery-images" bucket in Dashboard → Storage first.
-- Bucket settings: Public=YES, File size limit=5MB,
-- Allowed MIME types: image/jpeg, image/png, image/jpg, image/webp

DROP POLICY IF EXISTS "Users can upload delivery images" ON storage.objects;
CREATE POLICY "Users can upload delivery images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'delivery-images' AND
    auth.role() = 'authenticated'
  );

DROP POLICY IF EXISTS "Public can view delivery images" ON storage.objects;
CREATE POLICY "Public can view delivery images" ON storage.objects
  FOR SELECT USING (bucket_id = 'delivery-images');
