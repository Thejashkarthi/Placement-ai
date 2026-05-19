-- ============================================================
-- PlacementAI: Missing Table Creation Script
-- Run this in Supabase → SQL Editor
-- ============================================================

-- 1. REGISTRATIONS: tracks which students have applied to which drives
CREATE TABLE IF NOT EXISTS public.registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    drive_id UUID NOT NULL REFERENCES public.drives(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'registered',  -- registered, in_progress, completed, rejected, hired
    registered_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(drive_id, student_id)   -- prevent duplicate registrations
);

-- 2. ATTEMPTS: tracks a student's attempt at a specific round
CREATE TABLE IF NOT EXISTS public.attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    registration_id UUID REFERENCES public.registrations(id) ON DELETE CASCADE,
    round_id UUID NOT NULL REFERENCES public.rounds(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    drive_id UUID NOT NULL REFERENCES public.drives(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending',  -- pending, in_progress, submitted, evaluated
    answers_json JSONB,
    score NUMERIC(5,2),
    feedback TEXT,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    submitted_at TIMESTAMPTZ
);

-- 3. DECISIONS: final hire/reject decisions per student per drive
CREATE TABLE IF NOT EXISTS public.decisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    drive_id UUID NOT NULL REFERENCES public.drives(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    result TEXT NOT NULL,   -- hire, reject
    notes TEXT,
    decided_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(drive_id, student_id)
);

-- Enable Row Level Security (optional, but good practice)
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.decisions ENABLE ROW LEVEL SECURITY;

-- Allow all operations for now (you can restrict later)
CREATE POLICY "allow_all_registrations" ON public.registrations FOR ALL USING (true);
CREATE POLICY "allow_all_attempts" ON public.attempts FOR ALL USING (true);
CREATE POLICY "allow_all_decisions" ON public.decisions FOR ALL USING (true);
