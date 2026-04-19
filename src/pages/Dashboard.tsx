import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import PageTransition from '@/components/PageTransition';
import { useAuth } from '@/contexts/AuthContext';
import { mongodb } from '@/lib/mongodb';
import JobCard, { type Job } from '@/components/JobCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { TrendingUp, Briefcase, Target, Sparkles, Bot } from 'lucide-react';
import DashboardFilters, { defaultFilters, type Filters } from '@/components/DashboardFilters';
import { supabase } from '@/integrations/supabase/client';

interface AiRecommendation {
  job_id: string;
  score: number;
  reason: string;
}

const Dashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set());
  const [appliedJobIds, setAppliedJobIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [aiRecommendations, setAiRecommendations] = useState<AiRecommendation[]>([]);
  const [aiSummary, setAiSummary] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  // Combined skills from profile + filter selection (single source of truth)
  const combinedSkills = useMemo(() => [
    ...new Set(filters.skills.map(s => s.toLowerCase())),
  ], [filters.skills]);

  const fetchData = useCallback(async () => {
    setLoading(true);

    const jobsPromise = mongodb.find<Job>('jobs', { is_active: true }, { posted_at: -1 });

    let savedPromise = Promise.resolve([] as { job_id: string }[]);
    let appsPromise = Promise.resolve([] as { job_id: string }[]);

    if (user) {
      savedPromise = mongodb.find<{ job_id: string }>('saved_jobs', { user_id: user.id });
      appsPromise = mongodb.find<{ job_id: string }>('applications', { user_id: user.id });
    }

    const [jobsData, savedData, appsData] = await Promise.all([
      jobsPromise, savedPromise, appsPromise,
    ]);

    setJobs(jobsData || []);
    setSavedJobIds(new Set((savedData || []).map(s => s.job_id)));
    setAppliedJobIds(new Set((appsData || []).map(a => a.job_id)));
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Score and filter jobs reactively
  const preFilteredJobs = useMemo(() => {
    let result = jobs;
    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(j =>
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        (j.skills || []).some(s => s.toLowerCase().includes(q))
      );
    }
    if (filters.locations.length > 0) {
      result = result.filter(j => filters.locations.includes(j.location));
    }
    if (filters.jobTypes.length > 0) {
      result = result.filter(j => filters.jobTypes.includes(j.job_type));
    }
    if (filters.skills.length > 0) {
      result = result.filter(j =>
        filters.skills.some(fs => (j.skills || []).map(s => s.toLowerCase()).includes(fs.toLowerCase()))
      );
    }

    // Fuzzy skill matching: partial matches, abbreviations, related terms
    if (combinedSkills.length > 0) {
      result = result.map(j => {
        const jobSkillsLower = (j.skills || []).map(s => s.toLowerCase());
        let totalScore = 0;

        for (const userSkill of combinedSkills) {
          let bestMatch = 0;
          for (const jobSkill of jobSkillsLower) {
            // Exact match
            if (jobSkill === userSkill) { bestMatch = Math.max(bestMatch, 1); continue; }
            // One contains the other (e.g. "react" matches "react.js", "reactjs", "react native")
            if (jobSkill.includes(userSkill) || userSkill.includes(jobSkill)) {
              bestMatch = Math.max(bestMatch, 0.85);
              continue;
            }
            // Normalized containment (e.g. "js" in "javascript", "ts" in "typescript")
            const stripped = (s: string) => s.replace(/[.\-_\s]/g, '');
            if (stripped(jobSkill).includes(stripped(userSkill)) || stripped(userSkill).includes(stripped(jobSkill))) {
              bestMatch = Math.max(bestMatch, 0.75);
              continue;
            }
            // Token overlap (e.g. "machine learning" ↔ "ml engineering")
            const userTokens = userSkill.split(/[\s.\-_/]+/).filter(Boolean);
            const jobTokens = jobSkill.split(/[\s.\-_/]+/).filter(Boolean);
            const overlap = userTokens.filter(ut => jobTokens.some(jt => jt.includes(ut) || ut.includes(jt))).length;
            if (overlap > 0) {
              bestMatch = Math.max(bestMatch, 0.5 * (overlap / Math.max(userTokens.length, jobTokens.length)));
            }
          }
          totalScore += bestMatch;
        }

        const score = Math.round((totalScore / Math.max(combinedSkills.length, 1)) * 100);
        return { ...j, match_score: score };
      }).sort((a, b) => (b.match_score ?? 0) - (a.match_score ?? 0));
    }

    return result;
  }, [jobs, filters.search, filters.locations, filters.jobTypes, filters.skills, combinedSkills]);

  const handleAiRecommend = async () => {
    if (!user || combinedSkills.length === 0) return;
    const jobsToAnalyze = preFilteredJobs.length > 0 ? preFilteredJobs : jobs;
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-recommend', {
        body: {
          userSkills: filters.skills,
          userDesiredRole: '',
          userExperience: 0,
          userLocation: '',
          jobs: jobsToAnalyze.map(j => ({
            id: j.id, title: j.title, company: j.company,
            location: j.location, job_type: j.job_type,
            skills: j.skills, salary_min: j.salary_min, salary_max: j.salary_max,
          })),
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const recs = data.recommendations || [];
      setAiRecommendations(recs);
      setAiSummary(data.summary || '');

      setJobs(prev => prev.map(j => {
        const rec = recs.find((r: AiRecommendation) => r.job_id === j.id);
        if (rec) return { ...j, match_score: rec.score };
        return j;
      }).sort((a, b) => (b.match_score ?? 0) - (a.match_score ?? 0)));

      setFilters(f => ({ ...f, tab: 'recommended' }));
      const filterInfo = preFilteredJobs.length < jobs.length ? ` (filtered from ${jobs.length} total)` : '';
      toast({ title: '✨ AI Analysis Complete', description: `Ranked ${recs.length} jobs${filterInfo}.` });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to get AI recommendations';
      toast({ title: 'AI Error', description: message, variant: 'destructive' });
    }
    setAiLoading(false);
  };

  const requireAuth = (action: () => void) => {
    if (!user) {
      toast({ title: 'Sign in required', description: 'Please sign in to perform this action.' });
      navigate('/auth');
      return;
    }
    action();
  };

  const handleApply = async (jobId: string) => {
    requireAuth(async () => {
      try {
        await mongodb.insertOne('applications', {
          user_id: user!.id, job_id: jobId, status: 'applied',
          applied_at: new Date().toISOString(), updated_at: new Date().toISOString(),
        });
        setAppliedJobIds(prev => new Set(prev).add(jobId));
        toast({ title: 'Applied!', description: 'Your application has been submitted.' });
      } catch {
        toast({ title: 'Error', description: 'Could not apply to this job.', variant: 'destructive' });
      }
    });
  };

  const handleToggleSave = async (jobId: string) => {
    requireAuth(async () => {
      if (savedJobIds.has(jobId)) {
        await mongodb.deleteOne('saved_jobs', { user_id: user!.id, job_id: jobId });
        setSavedJobIds(prev => { const s = new Set(prev); s.delete(jobId); return s; });
      } else {
        await mongodb.insertOne('saved_jobs', {
          user_id: user!.id, job_id: jobId, saved_at: new Date().toISOString(),
        });
        setSavedJobIds(prev => new Set(prev).add(jobId));
      }
    });
  };

  const aiReasonMap = useMemo(() => {
    const map = new Map<string, string>();
    aiRecommendations.forEach(r => map.set(r.job_id, r.reason));
    return map;
  }, [aiRecommendations]);

  const filtered = useMemo(() => {
    let result = preFilteredJobs;

    if (filters.tab === 'recommended') {
      result = result.filter(j => (j.match_score ?? 0) >= 60);
    } else if (filters.tab === 'saved') {
      result = result.filter(j => savedJobIds.has(j.id));
    } else if (filters.tab === 'applied') {
      result = result.filter(j => appliedJobIds.has(j.id));
    }

    if (filters.matchMin > 0) {
      result = result.filter(j => (j.match_score ?? 0) >= filters.matchMin);
    }

    return result;
  }, [preFilteredJobs, filters.tab, filters.matchMin, savedJobIds, appliedJobIds]);

  const hasSkills = combinedSkills.length > 0;

  const stats = [
    { label: 'Recommendations', value: jobs.length, icon: Sparkles, color: 'text-primary' },
    { label: 'Applications', value: appliedJobIds.size, icon: Briefcase, color: 'text-success' },
    { label: 'Saved', value: savedJobIds.size, icon: Target, color: 'text-warning' },
    { label: 'Match Rate', value: hasSkills ? `${Math.round(preFilteredJobs.reduce((a, j) => a + (j.match_score ?? 0), 0) / Math.max(preFilteredJobs.length, 1))}%` : 'N/A', icon: TrendingUp, color: 'text-primary' },
  ];

  return (
    <PageTransition>
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-2xl font-heading font-bold text-foreground">
          {user
            ? `Welcome back${user.user_metadata?.full_name ? `, ${user.user_metadata.full_name.split(' ')[0]}` : ''}`
            : 'Browse Jobs'}
        </h1>
        <p className="text-muted-foreground mt-1">
          {user
            ? 'Select skill filters to get matched jobs.'
            : 'Sign in to get personalized recommendations and apply to jobs.'}
        </p>
      </motion.div>

      {user && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
            >
              <Card className="bg-card border-border hover:border-primary/15 transition-colors duration-300">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className={`p-2 rounded-lg bg-accent ${stat.color}`}>
                    <stat.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xl font-heading font-bold text-foreground">{stat.value}</p>
                    <p className="text-[11px] text-muted-foreground leading-tight">{stat.label}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <DashboardFilters
        jobs={jobs}
        filters={filters}
        onFiltersChange={setFilters}
        profileSkills={[]}
        savedJobIds={savedJobIds}
        appliedJobIds={appliedJobIds}
        hasProfile={!!user}
        hasActiveSkills={hasSkills}
        onAiRecommend={handleAiRecommend}
        aiLoading={aiLoading}
      />

      {/* AI Summary */}
      {aiSummary && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="bg-gradient-to-r from-primary/10 to-primary-glow/10 border-primary/20 backdrop-blur-sm">
            <CardContent className="p-4 flex gap-3">
              <Bot className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-foreground mb-1">AI Career Insight</p>
                <p className="text-sm text-muted-foreground">{aiSummary}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
             <Card key={i} className="bg-card border-border overflow-hidden">
               <CardContent className="p-5">
                 <div className="flex gap-4">
                   <div className="h-12 w-12 rounded-xl animate-shimmer" />
                   <div className="flex-1 space-y-2.5">
                     <div className="h-5 w-48 rounded-md animate-shimmer" />
                     <div className="h-4 w-32 rounded-md animate-shimmer" />
                     <div className="h-4 w-64 rounded-md animate-shimmer" />
                   </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          <CardHeader className="p-0">
             <CardTitle className="text-lg font-heading text-foreground">
               {filters.tab === 'saved' ? 'Saved Jobs' :
                filters.tab === 'applied' ? 'Applied Jobs' :
                filters.tab === 'recommended' ? 'Best Matches' :
                filters.search ? 'Search Results' : (hasSkills ? 'Recommended for you' : 'All jobs')}
               {' '}({filtered.length})
             </CardTitle>
           </CardHeader>
           {filtered.length === 0 ? (
             <Card className="bg-card border-border">
               <CardContent className="p-8 text-center text-muted-foreground">
                {filters.tab === 'recommended'
                  ? 'No jobs match 60%+ of your skills. Try selecting different skill filters or adding skills to your profile.'
                  : filters.tab === 'saved'
                  ? 'No saved jobs yet. Browse jobs and save the ones you like.'
                  : filters.tab === 'applied'
                  ? 'No applications yet. Start applying to jobs!'
                  : 'No jobs found matching your filters.'}
              </CardContent>
            </Card>
          ) : (
            filtered.map((job, i) => (
              <div key={job.id}>
                <JobCard
                  job={job}
                  index={i}
                  isSaved={savedJobIds.has(job.id)}
                  isApplied={appliedJobIds.has(job.id)}
                  isBestMatch={i < 3 && hasSkills && (job.match_score ?? 0) > 0}
        matchedSkills={combinedSkills.filter(s => {
                    const jobLower = (job.skills || []).map(js => js.toLowerCase());
                    const stripped = (v: string) => v.replace(/[.\-_\s]/g, '');
                    return jobLower.some(js => js === s || js.includes(s) || s.includes(js) || stripped(js).includes(stripped(s)) || stripped(s).includes(stripped(js)));
                  })}
                  onApply={handleApply}
                  onToggleSave={handleToggleSave}
                />
                {aiReasonMap.has(job.id) && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="ml-16 -mt-1 mb-2"
                  >
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-normal py-1 px-2.5">
                      <Bot className="h-3 w-3" />
                      {aiReasonMap.get(job.id)}
                    </div>
                  </motion.div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
    </PageTransition>
  );
};

export default Dashboard;
