-- Add completed_at column and update status constraint
-- Run this in Supabase SQL Editor

-- Add completed_at column if it doesn't exist
ALTER TABLE deliveries 
ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITH TIME ZONE;

-- Update status constraint to include 'completed'
ALTER TABLE deliveries 
DROP CONSTRAINT IF EXISTS deliveries_status_check;

ALTER TABLE deliveries 
ADD CONSTRAINT deliveries_status_check 
CHECK (status IN ('pending', 'accepted', 'picked_up', 'in_transit', 'delivered', 'completed', 'cancelled', 'disputed'));


