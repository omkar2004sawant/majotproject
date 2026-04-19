-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  headline TEXT,
  location TEXT,
  bio TEXT,
  skills TEXT[] DEFAULT '{}',
  experience_years INTEGER DEFAULT 0,
  desired_role TEXT,
  desired_salary_min INTEGER,
  desired_salary_max INTEGER,
  avatar_url TEXT,
  resume_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Jobs table
CREATE TABLE public.jobs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  company_logo TEXT,
  location TEXT NOT NULL,
  job_type TEXT NOT NULL DEFAULT 'Full-time',
  salary_min INTEGER,
  salary_max INTEGER,
  description TEXT,
  requirements TEXT[] DEFAULT '{}',
  skills TEXT[] DEFAULT '{}',
  posted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  is_active BOOLEAN NOT NULL DEFAULT true
);

ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authenticated can view active jobs" ON public.jobs FOR SELECT TO authenticated USING (is_active = true);

-- Applications table
CREATE TABLE public.applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'applied' CHECK (status IN ('applied', 'reviewing', 'interview', 'offered', 'rejected', 'withdrawn')),
  applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  notes TEXT,
  UNIQUE(user_id, job_id)
);

ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own applications" ON public.applications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own applications" ON public.applications FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own applications" ON public.applications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own applications" ON public.applications FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON public.applications
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Saved jobs
CREATE TABLE public.saved_jobs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  saved_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, job_id)
);

ALTER TABLE public.saved_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their saved jobs" ON public.saved_jobs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can save jobs" ON public.saved_jobs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unsave jobs" ON public.saved_jobs FOR DELETE USING (auth.uid() = user_id);

-- Seed sample jobs
INSERT INTO public.jobs (title, company, location, job_type, salary_min, salary_max, description, requirements, skills) VALUES
('Senior Frontend Engineer', 'TechCorp', 'San Francisco, CA', 'Full-time', 150000, 200000, 'We are looking for a senior frontend engineer to lead our web application development.', ARRAY['5+ years React experience', 'Strong TypeScript skills', 'Experience with state management'], ARRAY['React', 'TypeScript', 'Next.js', 'GraphQL', 'CSS']),
('Machine Learning Engineer', 'DataLab AI', 'New York, NY', 'Full-time', 160000, 220000, 'Join our ML team to build and deploy production machine learning models.', ARRAY['MS/PhD in CS or related field', '3+ years ML experience', 'Python proficiency'], ARRAY['Python', 'TensorFlow', 'PyTorch', 'NLP', 'SQL']),
('Full Stack Developer', 'StartupHub', 'Remote', 'Full-time', 120000, 170000, 'Build end-to-end features for our growing SaaS platform.', ARRAY['3+ years full stack experience', 'Node.js and React', 'Database design experience'], ARRAY['React', 'Node.js', 'PostgreSQL', 'TypeScript', 'AWS']),
('Data Scientist', 'Analytics Pro', 'Austin, TX', 'Full-time', 130000, 180000, 'Analyze complex datasets to drive business decisions.', ARRAY['Strong statistical background', 'Experience with Python data stack', 'Communication skills'], ARRAY['Python', 'SQL', 'Pandas', 'Scikit-learn', 'Tableau']),
('DevOps Engineer', 'CloudScale', 'Seattle, WA', 'Full-time', 140000, 190000, 'Design and maintain our cloud infrastructure.', ARRAY['Experience with AWS/GCP', 'Kubernetes expertise', 'Infrastructure as Code'], ARRAY['AWS', 'Kubernetes', 'Docker', 'Terraform', 'Python']),
('Product Designer', 'DesignFirst', 'Los Angeles, CA', 'Full-time', 110000, 160000, 'Create beautiful, intuitive user experiences.', ARRAY['5+ years product design', 'Strong portfolio', 'User research experience'], ARRAY['Figma', 'User Research', 'Prototyping', 'Design Systems', 'Accessibility']),
('Backend Engineer', 'FinTech Solutions', 'Chicago, IL', 'Full-time', 145000, 195000, 'Build robust and secure backend services.', ARRAY['Experience with distributed systems', 'Strong security mindset', 'API design experience'], ARRAY['Go', 'PostgreSQL', 'gRPC', 'Microservices', 'Redis']),
('iOS Developer', 'MobileFirst', 'Remote', 'Contract', 90000, 140000, 'Develop and maintain our flagship iOS application.', ARRAY['3+ years iOS development', 'Swift proficiency', 'App Store deployment experience'], ARRAY['Swift', 'SwiftUI', 'UIKit', 'Core Data', 'Xcode']);