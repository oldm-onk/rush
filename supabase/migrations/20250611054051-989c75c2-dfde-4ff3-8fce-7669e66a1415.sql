-- Create schools table with predefined school IDs
CREATE TABLE public.schools (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Insert predefined schools
INSERT INTO public.schools (id, name) VALUES
('TESTID', 'Test School'),
('aaryanautism', 'Special Admin School'),
('7QX3L9@LAFEST25', 'St. Thomas Central School'),
('Z2KMN8@LAFEST25', 'St. Thomas Residential School'),
('V84PLT@LAFEST25', 'Sarvodaya Vidyalaya CBSE'),
('RX51WN@LAFEST25', 'Sarvodaya Vidyalaya ICSE'),
('KJ7B3A@LAFEST25', 'Navajeevan Bethany'),
('M5Z9QE@LAFEST25', 'VSSC'),
('G6YV2U@LAFEST25', 'Good Shepherd'),
('BXP3K1@LAFEST25', 'L’école Chempaka ISC'),
('T98RLC@LAFEST25', 'L’école Chempaka International'),
('DQ5NZW@LAFEST25', 'TRINS'),
('H3ML7K@LAFEST25', 'CNS ICSE'),
('N9W8EZ@LAFEST25', 'CNS Central'),
('WJZ46Q@LAFEST25', 'CNIS'),
('YX2BTV@LAFEST25', 'HAISC'),
('UF7KME@LAFEST25', 'Sainik School'),


-- Create events table
CREATE TABLE public.events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  min_participants INTEGER NOT NULL,
  max_participants INTEGER NOT NULL,
  notes TEXT,
  teams_of_two BOOLEAN DEFAULT false,
  exact_number BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Insert events
INSERT INTO public.events (id, name, min_participants, max_participants, notes, teams_of_two, exact_number) VALUES
('harmony', 'Harmony', 5, 10, 'Optional', false, false),
('dance-o-mania', 'Dance-o-Mania', 8, 16, 'Optional', false, false),
('la-persona', 'La Persona', 1, 4, 'Optional', false, false),
('block-tangles', 'Block & Tangles', 2, 4, 'Teams of 2 only', true, false),
('lebate', 'Lebate', 2, 2, 'Exactly 2', false, true),
('enquesta', 'Enquesta', 2, 12, 'Teams of 2 only (max 6 teams)', true, false),
('lusion', 'Lusion', 5, 5, 'Exactly 5', false, true);

-- Create registrations table
CREATE TABLE public.registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id TEXT REFERENCES public.schools(id) NOT NULL,
  school_email TEXT NOT NULL,
  representative_name TEXT NOT NULL,
  representative_phone TEXT NOT NULL,
  non_participants INTEGER DEFAULT 0,
  veg_coupons INTEGER DEFAULT 0,
  non_veg_coupons INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pending',
  email_sent BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create event_registrations table (many-to-many between registrations and events)
CREATE TABLE public.event_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id UUID REFERENCES public.registrations(id) ON DELETE CASCADE,
  event_id TEXT REFERENCES public.events(id),
  leader_name TEXT NOT NULL,
  leader_phone TEXT NOT NULL,
  participant_count INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create participants table
CREATE TABLE public.participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_registration_id UUID REFERENCES public.event_registrations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  is_leader BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create teachers table
CREATE TABLE public.teachers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id UUID REFERENCES public.registrations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;

-- Create policies for public read access (since this is a registration system)
CREATE POLICY "Anyone can read schools" ON public.schools FOR SELECT USING (true);
CREATE POLICY "Anyone can read events" ON public.events FOR SELECT USING (true);
CREATE POLICY "Anyone can read registrations" ON public.registrations FOR SELECT USING (true);
CREATE POLICY "Anyone can read event_registrations" ON public.event_registrations FOR SELECT USING (true);
CREATE POLICY "Anyone can read participants" ON public.participants FOR SELECT USING (true);
CREATE POLICY "Anyone can read teachers" ON public.teachers FOR SELECT USING (true);

-- Create policies for inserts (anyone can register)
CREATE POLICY "Anyone can insert registrations" ON public.registrations FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can insert event_registrations" ON public.event_registrations FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can insert participants" ON public.participants FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can insert teachers" ON public.teachers FOR INSERT WITH CHECK (true);

-- Create policies for updates (for admin functionality)
CREATE POLICY "Anyone can update registrations" ON public.registrations FOR UPDATE USING (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_registrations_updated_at
  BEFORE UPDATE ON public.registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
