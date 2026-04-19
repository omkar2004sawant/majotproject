import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import PageTransition from '@/components/PageTransition';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { User, MapPin, Briefcase, DollarSign, Zap, Save, Plus, X, Loader2 } from 'lucide-react';

interface Profile {
  full_name: string | null;
  headline: string | null;
  bio: string | null;
  location: string | null;
  desired_role: string | null;
  experience_years: number | null;
  desired_salary_min: number | null;
  desired_salary_max: number | null;
  skills: string[] | null;
}

const ProfilePage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState<Profile>({
    full_name: '', headline: '', bio: '', location: '',
    desired_role: '', experience_years: 0,
    desired_salary_min: null, desired_salary_max: null,
    skills: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newSkill, setNewSkill] = useState('');

  const fetchProfile = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!error && data) {
      setProfile({
        full_name: data.full_name,
        headline: data.headline,
        bio: data.bio,
        location: data.location,
        desired_role: data.desired_role,
        experience_years: data.experience_years,
        desired_salary_min: data.desired_salary_min,
        desired_salary_max: data.desired_salary_max,
        skills: data.skills || [],
      });
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: profile.full_name,
        headline: profile.headline,
        bio: profile.bio,
        location: profile.location,
        desired_role: profile.desired_role,
        experience_years: profile.experience_years,
        desired_salary_min: profile.desired_salary_min,
        desired_salary_max: profile.desired_salary_max,
        skills: profile.skills,
      })
      .eq('user_id', user.id);

    if (error) {
      toast({ title: 'Error', description: 'Failed to save profile.', variant: 'destructive' });
    } else {
      toast({ title: 'Profile updated!', description: 'Your changes have been saved.' });
    }
    setSaving(false);
  };

  const addSkill = () => {
    const skill = newSkill.trim();
    if (!skill || (profile.skills || []).some(s => s.toLowerCase() === skill.toLowerCase())) return;
    setProfile(p => ({ ...p, skills: [...(p.skills || []), skill] }));
    setNewSkill('');
  };

  const removeSkill = (skill: string) => {
    setProfile(p => ({ ...p, skills: (p.skills || []).filter(s => s !== skill) }));
  };

  if (loading) {
    return (
      <PageTransition>
        <div className="max-w-2xl mx-auto space-y-6">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse"><CardContent className="p-6"><div className="h-24 bg-muted rounded" /></CardContent></Card>
          ))}
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="max-w-2xl mx-auto space-y-6">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <h1 className="text-2xl font-heading font-bold text-foreground">Profile Settings</h1>
          <p className="text-muted-foreground mt-1">Update your profile to get better job recommendations</p>
        </motion.div>

        {/* Personal Info */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg font-heading flex items-center gap-2"><User className="h-5 w-5 text-primary" /> Personal Info</CardTitle>
            <CardDescription>Your basic information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input id="fullName" value={profile.full_name || ''} onChange={e => setProfile(p => ({ ...p, full_name: e.target.value }))} placeholder="John Doe" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location" className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> Location</Label>
                <Input id="location" value={profile.location || ''} onChange={e => setProfile(p => ({ ...p, location: e.target.value }))} placeholder="San Francisco, CA" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="headline">Headline</Label>
              <Input id="headline" value={profile.headline || ''} onChange={e => setProfile(p => ({ ...p, headline: e.target.value }))} placeholder="Senior Frontend Engineer" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea id="bio" value={profile.bio || ''} onChange={e => setProfile(p => ({ ...p, bio: e.target.value }))} placeholder="Tell us about yourself..." rows={3} />
            </div>
          </CardContent>
        </Card>

        {/* Career Preferences */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg font-heading flex items-center gap-2"><Briefcase className="h-5 w-5 text-primary" /> Career Preferences</CardTitle>
            <CardDescription>Help us match you with the right roles</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="desiredRole">Desired Role</Label>
                <Input id="desiredRole" value={profile.desired_role || ''} onChange={e => setProfile(p => ({ ...p, desired_role: e.target.value }))} placeholder="Frontend Engineer" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="experience">Years of Experience</Label>
                <Input id="experience" type="number" min={0} max={50} value={profile.experience_years ?? 0} onChange={e => setProfile(p => ({ ...p, experience_years: parseInt(e.target.value) || 0 }))} />
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="salaryMin" className="flex items-center gap-1.5"><DollarSign className="h-3.5 w-3.5" /> Min Salary</Label>
                <Input id="salaryMin" type="number" value={profile.desired_salary_min ?? ''} onChange={e => setProfile(p => ({ ...p, desired_salary_min: parseInt(e.target.value) || null }))} placeholder="80000" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="salaryMax" className="flex items-center gap-1.5"><DollarSign className="h-3.5 w-3.5" /> Max Salary</Label>
                <Input id="salaryMax" type="number" value={profile.desired_salary_max ?? ''} onChange={e => setProfile(p => ({ ...p, desired_salary_max: parseInt(e.target.value) || null }))} placeholder="150000" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Skills */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg font-heading flex items-center gap-2"><Zap className="h-5 w-5 text-primary" /> Skills</CardTitle>
            <CardDescription>Add your technical and soft skills for better matching</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={newSkill}
                onChange={e => setNewSkill(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }}
                placeholder="Add a skill (e.g. React, Python, SQL)"
                className="flex-1"
              />
              <Button onClick={addSkill} disabled={!newSkill.trim()} variant="outline" className="gap-1.5 shrink-0">
                <Plus className="h-4 w-4" /> Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(profile.skills || []).map(skill => (
                <Badge key={skill} variant="secondary" className="gap-1.5 pl-3 pr-1.5 py-1.5 text-sm">
                  {skill}
                  <button onClick={() => removeSkill(skill)} className="ml-1 rounded-full p-0.5 hover:bg-destructive/20 transition-colors">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              {(profile.skills || []).length === 0 && (
                <p className="text-sm text-muted-foreground">No skills added yet. Add skills to improve job matching.</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Save */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
          <Button onClick={handleSave} disabled={saving} size="lg" className="w-full gradient-bg font-semibold h-12 gap-2">
            {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </motion.div>
      </div>
    </PageTransition>
  );
};

export default ProfilePage;
