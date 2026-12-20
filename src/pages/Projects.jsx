import ErrorBoundary from '@/components/ErrorBoundary';
import { keyActivate } from '@/lib/keyActivate';
import React, { useState, useCallback, useEffect } from 'react';
import { formatClass } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';
import { useApp } from '@/lib/AppContext';
import { getProjects } from '@/lib/curriculum';
import PullToRefresh from '@/components/PullToRefresh';
import AISearchBar from '@/components/projects/AISearchBar';
import AIGeneratedProjectView from '@/components/projects/AIGeneratedProjectView';
import { generateOrRetrieveProject } from '@/lib/buildsheet/aiProjectSearch';
import { aiEnabled } from '@/lib/features';
import { toast } from '@/components/ui/use-toast';
import { Clock, IndianRupee, ChevronRight, Wrench, Filter, Bot, Loader2, Cpu } from 'lucide-react';
import { useInk } from '@/lib/ui/ink';
import { projectCost } from '@/components/projects/projectCost';

export default function Projects() {
  const ink = useInk();
  const navigate = useNavigate();
  const { selectedClass } = useApp();
  const projects = getProjects(selectedClass);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  // Elapsed seconds, so a 25-second wait reads as progress rather than a hang.
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (!loading) return;
    setSecs(0);
    const t = setInterval(() => setSecs(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [loading]);
  const [generatedProject, setGeneratedProject] = useState(null);

  const handleRefresh = useCallback(async () => {
    await new Promise(r => setTimeout(r, 500));
  }, []);

  const handleGenerate = async (query) => {
    setLoading(true);
    setGeneratedProject(null);
    try {
      // curriculum match (zero AI) → cached DB match (zero AI) → one AI call (cached after)
      const result = await generateOrRetrieveProject(query);
      if (result.type === 'curriculum') {
        navigate(`/project/${result.project.id}`);
        setLoading(false);
        return;
      }
      setGeneratedProject(result.project);
    } catch (err) {
      console.error('Project search failed:', err);
      toast(aiEnabled
        ? { title: "Couldn't create that project", description: 'Please check your internet and try again.' }
        : { title: 'No matching project yet', description: 'The AI project creator is coming soon. Try a shorter search like "line follower" or "servo".' });
    } finally {
      setLoading(false);
    }
  };

  // Only offer difficulties this class actually has. The fixed list showed
  // an "Advanced" filter that was empty for Classes 6, 7 and 9 (and empty
  // Beginner/Intermediate filters elsewhere) — a dead end, not a filter.
  const counts = projects.reduce((acc, p) => ({ ...acc, [p.difficulty]: (acc[p.difficulty] || 0) + 1 }), {});
  const difficulties = ['all', ...['Beginner', 'Intermediate', 'Advanced'].filter(d => counts[d])];
  // A filter chosen in another class may not exist here; fall back to all.
  const activeFilter = difficulties.includes(filter) ? filter : 'all';
  const filtered = activeFilter === 'all' ? projects : projects.filter(p => p.difficulty === activeFilter);
  const diffColors = { Beginner: '#4ADE80', Intermediate: '#F59E0B', Advanced: '#EF4444' };

  // Show AI-generated project view if one was generated
  if (generatedProject && !loading) {
    return (
      <ErrorBoundary compact message="This AI project could not be shown. Try generating it again.">
        <AIGeneratedProjectView project={generatedProject} onBack={() => setGeneratedProject(null)} />
      </ErrorBoundary>
    );
  }

  return (
    <PullToRefresh onRefresh={handleRefresh}>
    <div className="max-w-5xl lg:max-w-6xl mx-auto px-4 py-4 space-y-4">
      <div className="animate-slide-up">
        <h1 className="text-2xl font-bold gradient-text">Projects</h1>
        <p className="text-sm text-muted-foreground">{aiEnabled ? 'Search any robotics project • AI generates instantly' : 'Search the project library'} • {formatClass(selectedClass)}</p>
      </div>

      {/* AI Search Bar */}
      <AISearchBar onGenerate={handleGenerate} loading={loading} />

      {/* AI Loading state */}
      {loading && (
        <div className="glass-strong rounded-3xl p-8 text-center animate-slide-up">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center mx-auto mb-4 animate-pulse-glow">
            <Bot className="w-8 h-8 text-cyan-400 animate-pulse" />
          </div>
          <h2 className="font-bold text-sm gradient-text mb-2">AI is designing your project...</h2>
          <div className="flex items-center justify-center gap-2 text-[10px] text-muted-foreground">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>{['Selecting components', 'Designing the circuit', 'Writing the code', 'Creating the build guide'][Math.min(3, Math.floor(secs / 6))]}</span>
          </div>
          <div className="w-44 h-1 mx-auto mt-3 rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-cyan-500 transition-all duration-1000" style={{ width: `${Math.min(95, secs * 4)}%` }} />
          </div>
          <p className="text-[10px] text-muted-foreground mt-2">{secs}s · usually 20-30 seconds</p>
        </div>
      )}

      {/* Filter */}
      {!loading && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2 animate-slide-up" style={{ animationDelay: '0.05s' }}>
          <Filter className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          {difficulties.map(d => (
            <button
              key={d}
              onClick={() => setFilter(d)}
              className={`text-xs px-3 py-1.5 rounded-full transition-all whitespace-nowrap ${
                activeFilter === d ? 'glass-strong text-cyan-400 neon-glow' : 'glass text-muted-foreground hover:text-cyan-400'
              }`}
            >
              {d === 'all' ? `All Projects (${projects.length})` : `${d} (${counts[d]})`}
            </button>
          ))}
        </div>
      )}

      {/* Project cards */}
      {!loading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((project, idx) => (
            <div role="button" tabIndex={0} aria-label={`Open project: ${project.title}`}
              key={project.id}
              onClick={() => navigate(`/project/${project.id}`)}
              onKeyDown={keyActivate(() => navigate(`/project/${project.id}`))}
              className="glass-strong rounded-2xl p-5 cursor-pointer hover:scale-[1.02] hover:neon-glow transition-all group animate-slide-up"
              style={{ animationDelay: `${idx * 0.06}s` }}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 rounded-xl bg-cyan-500/15 flex items-center justify-center">
                  <Wrench className="w-6 h-6 text-cyan-400" />
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ background: `${diffColors[project.difficulty]}20`, color: ink(diffColors[project.difficulty], 0.125) }}>
                  {project.difficulty}
                </span>
              </div>
              <h2 className="font-bold text-sm group-hover:text-cyan-400 transition-colors mb-1">{project.title}</h2>
              <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{project.description}</p>
              <div className="flex items-center gap-2 text-[10px]">
                <span className="glass px-2 py-1 rounded-full text-cyan-400 flex items-center gap-1"><Clock className="w-3 h-3" /> {project.estimatedTime}</span>
                <span className="glass px-2 py-1 rounded-full text-green-400 flex items-center gap-1" title="Sum of the component prices on the project page"><IndianRupee className="w-3 h-3" /> {projectCost(project).label}</span>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <Cpu className="w-3 h-3" /> {project.components.length} components
                </span>
                <ChevronRight className="w-4 h-4 text-cyan-400 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="text-center py-12">
          <Wrench className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">No projects for {formatClass(selectedClass)} yet.</p>
          <p className="text-xs text-muted-foreground mt-1">{aiEnabled ? 'Try searching above — AI can generate any project!' : 'Try searching the project library above.'}</p>
        </div>
      )}
    </div>
    </PullToRefresh>
  );
}