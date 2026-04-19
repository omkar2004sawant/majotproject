import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { MapPin, DollarSign, Clock, Bookmark, BookmarkCheck, Building2, Trophy } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

export interface Job {
  id: string;
  title: string;
  company: string;
  company_logo: string | null;
  company_url: string | null;
  location: string;
  job_type: string;
  salary_min: number | null;
  salary_max: number | null;
  description: string | null;
  requirements: string[];
  skills: string[];
  posted_at: string;
  match_score?: number;
}

interface JobCardProps {
  job: Job;
  isSaved?: boolean;
  isApplied?: boolean;
  isBestMatch?: boolean;
  matchedSkills?: string[];
  onApply?: (jobId: string) => void;
  onToggleSave?: (jobId: string) => void;
  index?: number;
}

const formatSalary = (min: number | null, max: number | null) => {
  if (!min && !max) return null;
  const fmt = (n: number) => `$${(n / 1000).toFixed(0)}K`;
  if (min && max) return `${fmt(min)} - ${fmt(max)}`;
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

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.06,
      duration: 0.5,
      ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
    },
  }),
};

const JobCard = ({ job, isSaved, isApplied, isBestMatch, matchedSkills = [], onApply, onToggleSave, index = 0 }: JobCardProps) => {
  const salary = formatSalary(job.salary_min, job.salary_max);
  const navigate = useNavigate();
  const matchedSet = new Set(matchedSkills.map(s => s.toLowerCase()));

  const sortedSkills = [...(job.skills || [])].sort((a, b) => {
    const aMatched = matchedSet.has(a.toLowerCase()) ? 0 : 1;
    const bMatched = matchedSet.has(b.toLowerCase()) ? 0 : 1;
    return aMatched - bMatched;
  });

  const handleCardClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    navigate(`/jobs/${job.id}`);
  };

  return (
    <motion.div
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      custom={index}
      whileHover={{ y: -2, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] } }}
      layout
    >
      <Card className={`group cursor-pointer overflow-hidden border transition-all duration-300 ${isBestMatch ? 'bg-primary/[0.03] border-primary/25 shadow-[0_0_24px_-8px_hsl(var(--primary)/0.12)]' : 'bg-card border-border hover:border-border/80 hover:shadow-md'}`} onClick={handleCardClick}>
        <CardContent className="p-5 relative">
          {isBestMatch && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute top-3 right-3"
            >
              <div className="inline-flex items-center gap-1 rounded-full bg-primary text-primary-foreground text-xs font-semibold px-2.5 py-1">
                <Trophy className="h-3 w-3" /> Best Match
              </div>
            </motion.div>
          )}
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-primary/[0.03] to-primary-glow/[0.03] opacity-0 pointer-events-none"
            whileHover={{ opacity: 1 }}
          />

          <div className="flex items-start justify-between gap-4 relative">
            <div className="flex items-start gap-4 flex-1">
              <motion.div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent border border-border"
                whileHover={{ rotate: 6, scale: 1.08 }}
                transition={{ type: 'spring', stiffness: 300 }}
              >
                <Building2 className="h-6 w-6 text-muted-foreground" />
              </motion.div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-heading font-bold text-foreground">{job.title}</h3>
                  {job.match_score !== undefined && job.match_score > 0 && (
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: index * 0.08 + 0.3, type: 'spring', stiffness: 300 }}
                      className="flex items-center gap-2 ml-1"
                    >
                      <Progress
                        value={job.match_score}
                        className={`h-2 w-20 bg-muted ${
                          job.match_score >= 80
                            ? '[&>div]:bg-success'
                            : job.match_score >= 60
                            ? '[&>div]:bg-warning'
                            : '[&>div]:bg-muted-foreground/40'
                        }`}
                      />
                      <span
                        className={`text-xs font-bold ${
                          job.match_score >= 80
                            ? 'text-success'
                            : job.match_score >= 60
                            ? 'text-warning'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {job.match_score}%
                      </span>
                    </motion.div>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-0.5">{job.company}</p>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {job.location}
                  </span>
                  {salary && (
                    <span className="flex items-center gap-1 font-medium text-foreground">
                      <DollarSign className="h-3.5 w-3.5" /> {salary}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {timeAgo(job.posted_at)}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">{job.job_type}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {sortedSkills.slice(0, 6).map((skill, si) => {
                    const isMatched = matchedSet.has(skill.toLowerCase());
                    return (
                      <motion.span
                        key={skill}
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
                          isMatched
                            ? 'bg-primary/20 text-primary border border-primary/30'
                            : 'bg-accent text-accent-foreground'
                        }`}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.08 + si * 0.04 + 0.2 }}
                      >
                        {isMatched && <span className="mr-1">✓</span>}
                        {skill}
                      </motion.span>
                    );
                  })}
                  {sortedSkills.length > 6 && (
                    <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium bg-accent text-accent-foreground">+{sortedSkills.length - 6}</span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2 shrink-0">
              <motion.div whileHover={{ scale: 1.2 }} whileTap={{ scale: 0.9 }} transition={{ type: 'spring', stiffness: 400 }}>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onToggleSave?.(job.id)}
                  className="h-9 w-9 text-muted-foreground hover:text-foreground hover:bg-accent"
                >
                  {isSaved ? (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 500 }}
                    >
                      <BookmarkCheck className="h-5 w-5 text-primary" />
                    </motion.div>
                  ) : (
                    <Bookmark className="h-5 w-5" />
                  )}
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                {job.company_url ? (
                  <Button
                    size="sm"
                    asChild
                    className="font-medium"
                  >
                    <a href={job.company_url} target="_blank" rel="noopener noreferrer">Apply ↗</a>
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={isApplied}
                    onClick={() => onApply?.(job.id)}
                    variant={isApplied ? 'secondary' : 'default'}
                    className="font-medium"
                  >
                    {isApplied ? 'Applied' : 'Apply'}
                  </Button>
                )}
              </motion.div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default JobCard;