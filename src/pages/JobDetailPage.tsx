import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { useAuth } from '@/contexts/AuthContext';
import { mongodb } from '@/lib/mongodb';
import { streamFromEdgeFunction } from '@/lib/streamAI';
import PageTransition from '@/components/PageTransition';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import {
  ArrowLeft, Building2, MapPin, DollarSign, Clock, Briefcase,
  Bookmark, BookmarkCheck, CheckCircle2, Sparkles, ExternalLink,
  FileText, MessageSquare, Bot, Copy, Check, Loader2,
} from 'lucide-react';
import type { Job } from '@/components/JobCard';

const formatSalary = (min: number | null, max: number | null) => {
  if (!min && !max) return null;
  const fmt = (n: number) => `$${(n / 1000).toFixed(0)}K`;
  if (min && max) return `${fmt(min)} – ${fmt(max)}`;
  if (min) return `From ${fmt(min)}`;
  return `Up to ${fmt(max!)}`;
};

const timeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return 'Today';
  if (days === 1) return '1 day ago';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
};

const JobDetailPage = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [isApplied, setIsApplied] = useState(false);

  // AI features state
  const [coverLetter, setCoverLetter] = useState('');
  const [coverLetterLoading, setCoverLetterLoading] = useState(false);
  const [interviewPrep, setInterviewPrep] = useState('');
  const [interviewPrepLoading, setInterviewPrepLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeAiTab, setActiveAiTab] = useState<'none' | 'cover' | 'interview'>('none');

  const fetchJob = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);

    const jobPromise = mongodb.findOne<Job>('jobs', { id: jobId });
    let savedPromise = Promise.resolve(null as { job_id: string } | null);
    let appPromise = Promise.resolve(null as { job_id: string } | null);

    if (user) {
      savedPromise = mongodb.findOne<{ job_id: string }>('saved_jobs', { user_id: user.id, job_id: jobId });
      appPromise = mongodb.findOne<{ job_id: string }>('applications', { user_id: user.id, job_id: jobId });
    }

    const [jobData, savedData, appData] = await Promise.all([jobPromise, savedPromise, appPromise]);

    if (jobData) setJob(jobData);
    setIsSaved(!!savedData);
    setIsApplied(!!appData);
    setLoading(false);
  }, [user, jobId]);

  useEffect(() => { fetchJob(); }, [fetchJob]);

  const requireAuth = (action: () => void) => {
    if (!user) {
      toast({ title: 'Sign in required', description: 'Please sign in to perform this action.' });
      navigate('/auth');
      return;
    }
    action();
  };

  const handleApply = () => {
    requireAuth(async () => {
      try {
        await mongodb.insertOne('applications', {
          user_id: user!.id, job_id: jobId!, status: 'applied',
          applied_at: new Date().toISOString(), updated_at: new Date().toISOString(),
        });
        setIsApplied(true);
        toast({ title: 'Applied!', description: 'Your application has been submitted.' });
      } catch {
        toast({ title: 'Error', description: 'Could not apply.', variant: 'destructive' });
      }
    });
  };

  const handleToggleSave = () => {
    requireAuth(async () => {
      if (isSaved) {
        await mongodb.deleteOne('saved_jobs', { user_id: user!.id, job_id: jobId! });
        setIsSaved(false);
      } else {
        await mongodb.insertOne('saved_jobs', { user_id: user!.id, job_id: jobId!, saved_at: new Date().toISOString() });
        setIsSaved(true);
      }
    });
  };

  const handleCoverLetter = () => {
    if (!job) return;
    requireAuth(async () => {
      setActiveAiTab('cover');
      setCoverLetter('');
      setCoverLetterLoading(true);
      await streamFromEdgeFunction({
        functionName: 'ai-cover-letter',
        body: {
          jobTitle: job.title,
          company: job.company,
          jobDescription: job.description,
          skills: job.skills,
          userSkills: [],
          userName: user?.user_metadata?.full_name || '',
          experience: 0,
        },
        onDelta: (text) => setCoverLetter(prev => prev + text),
        onDone: () => setCoverLetterLoading(false),
        onError: (err) => {
          setCoverLetterLoading(false);
          toast({ title: 'AI Error', description: err, variant: 'destructive' });
        },
      });
    });
  };

  const handleInterviewPrep = () => {
    if (!job) return;
    requireAuth(async () => {
      setActiveAiTab('interview');
      setInterviewPrep('');
      setInterviewPrepLoading(true);
      await streamFromEdgeFunction({
        functionName: 'ai-interview-prep',
        body: {
          jobTitle: job.title,
          company: job.company,
          jobDescription: job.description,
          skills: job.skills,
          userSkills: [],
          experience: 0,
        },
        onDelta: (text) => setInterviewPrep(prev => prev + text),
        onDone: () => setInterviewPrepLoading(false),
        onError: (err) => {
          setInterviewPrepLoading(false);
          toast({ title: 'AI Error', description: err, variant: 'destructive' });
        },
      });
    });
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: 'Copied!', description: 'Content copied to clipboard.' });
  };

  if (loading) {
    return (
      <PageTransition>
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="h-8 w-32 bg-muted rounded animate-pulse" />
          <Card className="animate-pulse bg-card border-border">
            <CardContent className="p-8 space-y-4">
              <div className="h-8 w-2/3 bg-muted rounded" />
              <div className="h-5 w-1/3 bg-muted rounded" />
              <div className="h-32 bg-muted rounded" />
            </CardContent>
          </Card>
        </div>
      </PageTransition>
    );
  }

  if (!job) {
    return (
      <PageTransition>
        <div className="max-w-3xl mx-auto text-center py-20">
          <p className="text-muted-foreground text-lg">Job not found.</p>
          <Button className="mt-4" onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>
        </div>
      </PageTransition>
    );
  }

  const salary = formatSalary(job.salary_min, job.salary_max);
  const allSkills = job.skills || [];

  return (
    <PageTransition>
      <div className="max-w-3xl mx-auto space-y-6">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-2 -ml-2 text-muted-foreground hover:text-foreground hover:bg-accent">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>

        {/* Job Header */}
        <Card className="bg-card border-border">
          <CardContent className="p-6 md:p-8">
            <div className="flex items-start gap-5">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.3 }}
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-accent border border-border"
              >
                <Building2 className="h-8 w-8 text-muted-foreground" />
              </motion.div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground">{job.title}</h1>
                    <p className="text-lg text-muted-foreground mt-1">{job.company}</p>
                  </div>
                  {job.match_score !== undefined && (
                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: 'spring' }}>
                      <Badge
                        className={`text-base px-3 py-1.5 font-bold ${
                          job.match_score >= 80
                            ? 'bg-success/20 text-success border-success/30'
                            : job.match_score >= 60
                            ? 'bg-warning/20 text-warning border-warning/30'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        <Sparkles className="h-4 w-4 mr-1.5" />
                        {job.match_score}% match
                      </Badge>
                    </motion.div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-4 mt-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {job.location}</span>
                  {salary && <span className="flex items-center gap-1.5 font-semibold text-foreground"><DollarSign className="h-4 w-4" /> {salary}</span>}
                  <span className="flex items-center gap-1.5"><Briefcase className="h-4 w-4" /> {job.job_type}</span>
                  <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" /> {timeAgo(job.posted_at)}</span>
                </div>
              </div>
            </div>

            <Separator className="my-6 bg-border" />

            {/* Action Buttons */}
            <div className="flex gap-3">
              {job.company_url ? (
                <Button size="lg" asChild className="flex-1 gap-2 font-semibold h-12">
                  <a href={job.company_url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-5 w-5" /> Apply on Company Site
                  </a>
                </Button>
              ) : (
                <Button
                  size="lg"
                  disabled={isApplied}
                  onClick={handleApply}
                  className="flex-1 gap-2 font-semibold h-12"
                  variant={isApplied ? 'secondary' : 'default'}
                >
                  {isApplied ? <><CheckCircle2 className="h-5 w-5" /> Applied</> : user ? 'Apply Now' : 'Sign in to Apply'}
                </Button>
              )}
              <Button
                size="lg"
                variant="outline"
                onClick={handleToggleSave}
                className="gap-2 h-12"
              >
                {isSaved ? <><BookmarkCheck className="h-5 w-5 text-primary" /> Saved</> : <><Bookmark className="h-5 w-5" /> Save</>}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* AI Tools */}
        {user && (
          <Card className="bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-heading text-foreground flex items-center gap-2">
                <Bot className="h-5 w-5 text-primary" />
                AI-Powered Tools
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-3">
                <Button
                  variant={activeAiTab === 'cover' ? 'default' : 'outline'}
                  onClick={handleCoverLetter}
                  disabled={coverLetterLoading}
                  className="gap-2"
                >
                  {coverLetterLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                  Generate Cover Letter
                </Button>
                <Button
                  variant={activeAiTab === 'interview' ? 'default' : 'outline'}
                  onClick={handleInterviewPrep}
                  disabled={interviewPrepLoading}
                  className="gap-2"
                >
                  {interviewPrepLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
                  Interview Prep
                </Button>
              </div>

              <AnimatePresence mode="wait">
                {activeAiTab !== 'none' && (
                  <motion.div
                    key={activeAiTab}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="relative rounded-lg bg-card border border-border p-5">
                      {(activeAiTab === 'cover' ? coverLetter : interviewPrep) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="absolute top-3 right-3 gap-1.5 text-xs text-muted-foreground"
                          onClick={() => handleCopy(activeAiTab === 'cover' ? coverLetter : interviewPrep)}
                        >
                          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          {copied ? 'Copied' : 'Copy'}
                        </Button>
                      )}
                      <div className="prose prose-sm max-w-none text-foreground prose-headings:text-foreground prose-strong:text-foreground prose-li:text-foreground/90">
                        {(activeAiTab === 'cover' ? coverLetterLoading : interviewPrepLoading) && 
                         !(activeAiTab === 'cover' ? coverLetter : interviewPrep) && (
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>{activeAiTab === 'cover' ? 'Writing your cover letter...' : 'Preparing interview guide...'}</span>
                          </div>
                        )}
                        <ReactMarkdown>
                          {activeAiTab === 'cover' ? coverLetter : interviewPrep}
                        </ReactMarkdown>
                        {(activeAiTab === 'cover' ? coverLetterLoading : interviewPrepLoading) &&
                         (activeAiTab === 'cover' ? coverLetter : interviewPrep) && (
                          <span className="inline-block w-2 h-4 bg-primary animate-pulse ml-0.5" />
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        )}

        {/* Skills */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg font-heading text-foreground">Required Skills</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {allSkills.map(skill => (
                <Badge key={skill} variant="secondary">{skill}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Description */}
        {job.description && (
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg font-heading text-foreground">About the Role</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground leading-relaxed whitespace-pre-line">{job.description}</p>
            </CardContent>
          </Card>
        )}

        {/* Requirements */}
        {(job.requirements || []).length > 0 && (
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg font-heading text-foreground">Requirements</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5">
                {(job.requirements || []).map((req, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-start gap-3 text-muted-foreground"
                  >
                    <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
                    <span>{req}</span>
                  </motion.li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Company Info */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg font-heading text-foreground">About {job.company}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent border border-border">
                <Building2 className="h-7 w-7 text-muted-foreground" />
              </div>
              <div>
                <p className="font-heading font-bold text-foreground">{job.company}</p>
                <p className="text-sm text-muted-foreground">{job.location} · {job.job_type}</p>
              </div>
            </div>
            {job.company_url && (
              <Button asChild variant="outline" className="mt-4 gap-2">
                <a href={job.company_url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" /> Visit Company Careers
                </a>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
};

export default JobDetailPage;
