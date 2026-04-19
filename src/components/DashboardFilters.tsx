import { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import SearchableMultiSelect from '@/components/SearchableMultiSelect';
import {
  Search, SlidersHorizontal, MapPin, Briefcase,
  Zap, X, Sparkles, Bot, Plus,
} from 'lucide-react';
import type { Job } from '@/components/JobCard';

export interface Filters {
  search: string;
  locations: string[];
  jobTypes: string[];
  skills: string[];
  matchMin: number;
  tab: 'all' | 'recommended' | 'saved' | 'applied';
}

const defaultFilters: Filters = {
  search: '',
  locations: [],
  jobTypes: [],
  skills: [],
  matchMin: 0,
  tab: 'all',
};

interface DashboardFiltersProps {
  jobs: Job[];
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
  profileSkills: string[];
  savedJobIds: Set<string>;
  appliedJobIds: Set<string>;
  hasProfile: boolean;
  hasActiveSkills?: boolean;
  onAiRecommend?: () => void;
  aiLoading?: boolean;
}

const DashboardFilters = ({
  jobs, filters, onFiltersChange, profileSkills,
  savedJobIds, appliedJobIds, hasProfile, hasActiveSkills,
  onAiRecommend, aiLoading,
}: DashboardFiltersProps) => {
  const allLocations = useMemo(() => [...new Set(jobs.map(j => j.location))].sort(), [jobs]);
  const allJobTypes = useMemo(() => [...new Set(jobs.map(j => j.job_type))].sort(), [jobs]);
  const [customSkill, setCustomSkill] = useState('');
  const [customSkills, setCustomSkills] = useState<string[]>([]);

  const allSkills = useMemo(() => {
    const s = new Set<string>();
    jobs.forEach(j => (j.skills || []).forEach(sk => s.add(sk)));
    customSkills.forEach(sk => s.add(sk));
    return [...s].sort();
  }, [jobs, customSkills]);

  const addCustomSkill = () => {
    const skill = customSkill.trim();
    if (!skill) return;
    if (!allSkills.some(s => s.toLowerCase() === skill.toLowerCase())) {
      setCustomSkills(prev => [...prev, skill]);
    }
    if (!filters.skills.includes(skill)) {
      toggleArrayFilter('skills', skill);
    }
    setCustomSkill('');
  };

  const toggleArrayFilter = (key: 'locations' | 'jobTypes' | 'skills', value: string) => {
    const arr = filters[key];
    onFiltersChange({
      ...filters,
      [key]: arr.includes(value) ? arr.filter(v => v !== value) : [...arr, value],
    });
  };

  const activeFilterCount =
    filters.locations.length + filters.jobTypes.length + filters.skills.length +
    (filters.matchMin > 0 ? 1 : 0);

  const clearFilters = () => onFiltersChange({ ...defaultFilters, tab: filters.tab });

  const tabs = [
    { key: 'all' as const, label: 'All Jobs', count: jobs.length },
    ...(hasProfile ? [{ key: 'recommended' as const, label: 'Best Matches', count: jobs.filter(j => (j.match_score ?? 0) >= 60).length }] : []),
    { key: 'saved' as const, label: 'Saved', count: savedJobIds.size },
    { key: 'applied' as const, label: 'Applied', count: appliedJobIds.size },
  ];

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <Card className="bg-card border-border">
        <CardContent className="p-3">
          <div className="flex gap-2 flex-wrap">
            {tabs.map(tab => (
              <Button
                key={tab.key}
                variant={filters.tab === tab.key ? 'default' : 'ghost'}
                size="sm"
                onClick={() => onFiltersChange({ ...filters, tab: tab.key })}
                className={
                  filters.tab === tab.key
                    ? 'font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }
              >
                {tab.key === 'recommended' && <Sparkles className="h-3.5 w-3.5 mr-1.5" />}
                {tab.label}
                <span className="ml-1.5 text-xs opacity-70">({tab.count})</span>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* AI Recommendation Button */}
      {hasProfile && (profileSkills.length > 0 || filters.skills.length > 0) && (
        <Card className="bg-gradient-to-r from-primary/10 to-primary-glow/10 border-primary/20">
          <CardContent className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-primary/20">
                <Bot className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">AI-Powered Recommendations</p>
                <p className="text-xs text-muted-foreground">
                  {activeFilterCount > 0
                    ? `${activeFilterCount} filter${activeFilterCount > 1 ? 's' : ''} active — AI will rank filtered jobs`
                    : 'Get personalized job suggestions based on your skills'}
                </p>
              </div>
            </div>
            <Button
              onClick={onAiRecommend}
              disabled={aiLoading}
              className="font-semibold gap-2 shrink-0"
            >
              {aiLoading ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Get AI Picks
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search jobs by title, company, or skill..."
          value={filters.search}
          onChange={e => onFiltersChange({ ...filters, search: e.target.value })}
          className="pl-10"
        />
      </div>

      {/* Active filters pills */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {filters.locations.map(loc => (
            <span key={loc} className="inline-flex items-center gap-1 rounded-full bg-accent text-accent-foreground border border-border cursor-pointer hover:bg-accent/80 px-2.5 py-0.5 text-xs" onClick={() => toggleArrayFilter('locations', loc)}>
              <MapPin className="h-3 w-3" /> {loc} <X className="h-3 w-3" />
            </span>
          ))}
          {filters.jobTypes.map(jt => (
            <span key={jt} className="inline-flex items-center gap-1 rounded-full bg-accent text-accent-foreground border border-border cursor-pointer hover:bg-accent/80 px-2.5 py-0.5 text-xs" onClick={() => toggleArrayFilter('jobTypes', jt)}>
              <Briefcase className="h-3 w-3" /> {jt} <X className="h-3 w-3" />
            </span>
          ))}
          {filters.skills.map(sk => (
            <span key={sk} className="inline-flex items-center gap-1 rounded-full bg-accent text-accent-foreground border border-border cursor-pointer hover:bg-accent/80 px-2.5 py-0.5 text-xs" onClick={() => toggleArrayFilter('skills', sk)}>
              <Zap className="h-3 w-3" /> {sk} <X className="h-3 w-3" />
            </span>
          ))}
          <button onClick={clearFilters} className="text-xs text-muted-foreground hover:text-foreground underline">Clear all</button>
        </div>
      )}

      {/* Filter Panel */}
      <Card className="bg-card border-border">
        <CardContent className="p-5 space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-foreground flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4" /> Filters
            </span>
            {activeFilterCount > 0 && (
              <button onClick={clearFilters} className="text-xs text-muted-foreground hover:text-foreground underline">Reset all</button>
            )}
          </div>

          {/* Location */}
          <div className="space-y-2">
            <Label className="text-foreground flex items-center gap-2 text-sm font-semibold">
              <MapPin className="h-4 w-4" /> Location
            </Label>
            <SearchableMultiSelect
              options={allLocations}
              selected={filters.locations}
              onToggle={(val) => toggleArrayFilter('locations', val)}
              placeholder="Search locations..."
              icon={<MapPin className="h-3.5 w-3.5 shrink-0" />}
            />
          </div>

          {/* Job Type */}
          <div className="space-y-2">
            <Label className="text-foreground flex items-center gap-2 text-sm font-semibold">
              <Briefcase className="h-4 w-4" /> Job Type
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {allJobTypes.map(jt => (
                <span
                  key={jt}
                  className={`inline-flex items-center rounded-full cursor-pointer transition-all text-xs px-2.5 py-1 ${
                    filters.jobTypes.includes(jt)
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-accent text-accent-foreground border border-border hover:bg-accent/80'
                  }`}
                  onClick={() => toggleArrayFilter('jobTypes', jt)}
                >
                  {jt}
                </span>
              ))}
            </div>
          </div>

          {/* Skills */}
          <div className="space-y-2">
            <Label className="text-foreground flex items-center gap-2 text-sm font-semibold">
              <Zap className="h-4 w-4" /> Skills
            </Label>
            <SearchableMultiSelect
              options={allSkills}
              selected={filters.skills}
              onToggle={(val) => toggleArrayFilter('skills', val)}
              placeholder="Search skills..."
              icon={<Zap className="h-3.5 w-3.5 shrink-0" />}
              highlightedOptions={profileSkills.filter(s => allSkills.map(as => as.toLowerCase()).includes(s.toLowerCase())).map(s => allSkills.find(as => as.toLowerCase() === s.toLowerCase()) || s)}
            />
            {/* Add custom skill */}
            <div className="flex gap-1.5 mt-1.5">
              <Input
                value={customSkill}
                onChange={e => setCustomSkill(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomSkill(); } }}
                placeholder="Add a custom skill..."
                className="h-8 text-xs"
                maxLength={50}
              />
              <Button
                type="button"
                size="sm"
                onClick={addCustomSkill}
                disabled={!customSkill.trim()}
                className="h-8 px-3 gap-1"
                variant="outline"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </div>
          </div>

          {/* Match Score Minimum */}
          {hasActiveSkills && (
            <div className="space-y-3">
              <Label className="text-foreground flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="h-4 w-4" /> Minimum Match Score: {filters.matchMin}%
              </Label>
              <div className="px-2">
                <Slider
                  min={0}
                  max={100}
                  step={10}
                  value={[filters.matchMin]}
                  onValueChange={([v]) => onFiltersChange({ ...filters, matchMin: v })}
                  className="w-full"
                />
                <div className="flex justify-between mt-1 text-xs text-muted-foreground">
                  <span>Any</span>
                  <span>100%</span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export { defaultFilters };
export default DashboardFilters;