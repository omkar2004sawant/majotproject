import { useEffect, useState, useCallback } from 'react';
import PageTransition from '@/components/PageTransition';
import { useAuth } from '@/contexts/AuthContext';
import { mongodb } from '@/lib/mongodb';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Building2, MapPin, Calendar } from 'lucide-react';

interface ApplicationWithJob {
  _id?: string;
  job_id: string;
  user_id: string;
  status: string;
  applied_at: string;
  updated_at: string;
  notes: string | null;
  job?: {
    title: string;
    company: string;
    location: string;
    job_type: string;
  };
}

const statusColors: Record<string, string> = {
  applied: 'bg-accent text-accent-foreground',
  reviewing: 'bg-primary/10 text-primary',
  interview: 'bg-success/10 text-success',
  offered: 'bg-success/20 text-success',
  rejected: 'bg-destructive/10 text-destructive',
  withdrawn: 'bg-muted text-muted-foreground',
};

const ApplicationsPage = () => {
  const { user } = useAuth();
  const [applications, setApplications] = useState<ApplicationWithJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  const fetchApplications = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const apps = await mongodb.find<ApplicationWithJob>('applications', { user_id: user.id }, { applied_at: -1 });

    const jobIds = (apps || []).map(a => a.job_id);
    const jobs = jobIds.length > 0
      ? await mongodb.find<{ id: string; title: string; company: string; location: string; job_type: string }>('jobs', { id: { $in: jobIds } as unknown as string })
      : [];

    const jobMap = new Map((jobs || []).map(j => [j.id, j]));
    const enriched = (apps || []).map(a => ({ ...a, job: jobMap.get(a.job_id) }));

    setApplications(enriched);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchApplications(); }, [fetchApplications]);

  const handleWithdraw = async (app: ApplicationWithJob) => {
    await mongodb.updateOne('applications', { user_id: app.user_id, job_id: app.job_id }, { status: 'withdrawn', updated_at: new Date().toISOString() });
    fetchApplications();
  };

  const filtered = filter === 'all' ? applications : applications.filter(a => a.status === filter);

  const statusCounts = applications.reduce((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <PageTransition>
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-foreground">Applications</h1>
        <p className="text-muted-foreground mt-1">Track the status of your job applications</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge variant={filter === 'all' ? 'default' : 'outline'} className={`cursor-pointer ${filter === 'all' ? '' : 'text-muted-foreground'}`} onClick={() => setFilter('all')}>
          All ({applications.length})
        </Badge>
        {Object.entries(statusCounts).map(([status, count]) => (
          <Badge key={status} variant={filter === status ? 'default' : 'outline'} className={`cursor-pointer capitalize ${filter === status ? '' : 'text-muted-foreground'}`} onClick={() => setFilter(status)}>
            {status} ({count})
          </Badge>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse bg-muted border-border">
              <CardContent className="p-5"><div className="h-16 bg-muted-foreground/10 rounded" /></CardContent>
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="p-8 text-center text-muted-foreground">
            {applications.length === 0
              ? "You haven't applied to any jobs yet. Browse the dashboard to find opportunities!"
              : 'No applications match this filter.'}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((app, idx) => (
            <Card key={idx} className="card-hover bg-card border-border">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent shrink-0">
                      <Building2 className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <h3 className="font-heading font-semibold text-foreground">{app.job?.title || 'Unknown Job'}</h3>
                      <p className="text-sm text-muted-foreground">{app.job?.company || 'Unknown Company'}</p>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {app.job?.location || 'N/A'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" /> Applied {new Date(app.applied_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={`capitalize ${statusColors[app.status] || ''}`}>{app.status}</Badge>
                    {app.status === 'applied' && (
                      <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" onClick={() => handleWithdraw(app)}>Withdraw</Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
    </PageTransition>
  );
};

export default ApplicationsPage;