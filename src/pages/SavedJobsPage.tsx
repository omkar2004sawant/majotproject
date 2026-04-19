import { useEffect, useState, useCallback } from 'react';
import PageTransition from '@/components/PageTransition';
import { useAuth } from '@/contexts/AuthContext';
import { mongodb } from '@/lib/mongodb';
import JobCard, { type Job } from '@/components/JobCard';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

const SavedJobsPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [appliedJobIds, setAppliedJobIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const [savedData, appsData] = await Promise.all([
      mongodb.find<{ job_id: string }>('saved_jobs', { user_id: user.id }, { saved_at: -1 }),
      mongodb.find<{ job_id: string }>('applications', { user_id: user.id }),
    ]);

    const jobIds = (savedData || []).map(s => s.job_id);
    const jobsData = jobIds.length > 0
      ? await mongodb.find<Job>('jobs', { id: { $in: jobIds } as unknown as string })
      : [];

    setJobs(jobsData || []);
    setAppliedJobIds(new Set((appsData || []).map(a => a.job_id)));
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleUnsave = async (jobId: string) => {
    if (!user) return;
    await mongodb.deleteOne('saved_jobs', { user_id: user.id, job_id: jobId });
    setJobs(prev => prev.filter(j => j.id !== jobId));
  };

  const handleApply = async (jobId: string) => {
    if (!user) return;
    try {
      await mongodb.insertOne('applications', {
        user_id: user.id,
        job_id: jobId,
        status: 'applied',
        applied_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      setAppliedJobIds(prev => new Set(prev).add(jobId));
      toast({ title: 'Applied!' });
    } catch {
      toast({ title: 'Error', description: 'Could not apply.', variant: 'destructive' });
    }
  };

  return (
    <PageTransition>
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-foreground">Saved Jobs</h1>
        <p className="text-muted-foreground mt-1">Jobs you've bookmarked for later</p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map(i => (
            <Card key={i} className="animate-pulse bg-muted border-border">
              <CardContent className="p-5"><div className="h-20 bg-muted-foreground/10 rounded" /></CardContent>
            </Card>
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="p-8 text-center text-muted-foreground">
            No saved jobs yet. Browse the dashboard and bookmark jobs you're interested in.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              isSaved
              isApplied={appliedJobIds.has(job.id)}
              onApply={handleApply}
              onToggleSave={handleUnsave}
            />
          ))}
        </div>
      )}
    </div>
    </PageTransition>
  );
};

export default SavedJobsPage;