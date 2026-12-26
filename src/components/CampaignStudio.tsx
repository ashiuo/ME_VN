import { useState } from 'react';
import { Sparkles, CheckCircle, AlertTriangle, Download, X, Play, Shield, Globe, Award } from 'lucide-react';
import { CampaignPackage } from '../types/campaign';
import { validateCampaignPackage, exportCampaignToJSON } from '../engine/campaignPackage';
import { sound } from '../utils/audio';

interface CampaignStudioProps {
  isOpen: boolean;
  onClose: () => void;
  onInstallCampaign: (pkg: CampaignPackage) => void;
}

export function CampaignStudio({ isOpen, onClose, onInstallCampaign }: CampaignStudioProps) {
  const [stage, setStage] = useState<'plan' | 'review_plan' | 'assemble' | 'export'>('plan');
  const [isGenerating, setIsGenerating] = useState(false);

  // Form inputs
  const [title, setTitle] = useState('Protocol: Black Dawn');
  const [era, setEra] = useState('Terminus Systems, 2185 CE');
  const [setting, setSetting] = useState('Omega Station - Waste Conduits');
  const [protagonistSpecies, setProtagonistSpecies] = useState<'Turian' | 'Quarian' | 'Asari' | 'Salarian' | 'Human' | 'Krogan'>('Turian');
  const [coreConflict, setCoreConflict] = useState('Recovering a stolen Eclipse military cipher core before it is auctioned to Cerberus.');

  // Generated Plan & Package
  const [plan, setPlan] = useState<any>(null);
  const [assembledPackage, setAssembledPackage] = useState<CampaignPackage | null>(null);
  const [validationReport, setValidationReport] = useState<{ valid: boolean; errors: string[]; warnings: string[] } | null>(null);

  if (!isOpen) return null;

  // Step 1: Generate Plan
  const handleGeneratePlan = async () => {
    setIsGenerating(true);
    sound.playSelect();
    try {
      const res = await fetch('/api/gemini/campaign-studio/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          era,
          setting,
          protagonistSpecies,
          coreConflict,
        }),
      });
      const data = await res.json();
      if (data.success && data.plan) {
        setPlan(data.plan);
        setStage('review_plan');
        sound.playCodexPing();
      }
    } catch (e) {
      console.error('Plan generation error:', e);
    } finally {
      setIsGenerating(false);
    }
  };

  // Step 2: Assemble Full Package
  const handleAssemblePackage = async () => {
    if (!plan) return;
    setIsGenerating(true);
    sound.playSelect();
    try {
      const res = await fetch('/api/gemini/campaign-studio/assemble', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (data.success && data.package) {
        const pkg: CampaignPackage = data.package;
        const validation = validateCampaignPackage(pkg);
        setAssembledPackage(pkg);
        setValidationReport(validation);
        setStage('assemble');
        sound.playCodexPing();
      }
    } catch (e) {
      console.error('Package assembly error:', e);
    } finally {
      setIsGenerating(false);
    }
  };

  // Step 3: Install directly into game
  const handleInstallAndPlay = () => {
    if (!assembledPackage) return;
    sound.playSelect();
    onInstallCampaign(assembledPackage);
    onClose();
  };

  // Step 4: Export to JSON file download
  const handleDownloadJSON = () => {
    if (!assembledPackage) return;
    sound.playSelect();
    const jsonStr = exportCampaignToJSON(assembledPackage);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${assembledPackage.manifest.id}_dlc.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-cyan-500/40 rounded shadow-2xl flex flex-col overflow-hidden text-slate-100">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-cyan-500/20 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-cyan-400" />
            <div>
              <h2 className="text-lg font-bold tracking-wider text-cyan-300 font-mono uppercase">
                Campaign Creation Studio
              </h2>
              <p className="text-xs text-slate-400">
                Author portable, offline-playable Mass Effect branching DLC packages
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Pipeline Tabs */}
        <div className="grid grid-cols-3 border-b border-cyan-500/20 bg-slate-950/40 text-xs font-mono uppercase">
          <button
            onClick={() => setStage('plan')}
            className={`py-2.5 text-center transition ${
              stage === 'plan'
                ? 'bg-cyan-950/50 text-cyan-300 border-b-2 border-cyan-400 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            1. Campaign Blueprint
          </button>
          <button
            disabled={!plan}
            onClick={() => setStage('review_plan')}
            className={`py-2.5 text-center transition ${
              stage === 'review_plan'
                ? 'bg-cyan-950/50 text-cyan-300 border-b-2 border-cyan-400 font-bold'
                : plan
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-600 cursor-not-allowed'
            }`}
          >
            2. Mission Outlines
          </button>
          <button
            disabled={!assembledPackage}
            onClick={() => setStage('assemble')}
            className={`py-2.5 text-center transition ${
              stage === 'assemble' || stage === 'export'
                ? 'bg-cyan-950/50 text-cyan-300 border-b-2 border-cyan-400 font-bold'
                : assembledPackage
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-600 cursor-not-allowed'
            }`}
          >
            3. Package & Validation
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* STAGE 1: PLAN */}
          {stage === 'plan' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-cyan-400 uppercase mb-1">
                  Campaign Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-cyan-400 uppercase mb-1">
                    Era & Timeline
                  </label>
                  <input
                    type="text"
                    value={era}
                    onChange={e => setEra(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded px-3 py-2 text-sm text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-cyan-400 uppercase mb-1">
                    Operational Setting
                  </label>
                  <input
                    type="text"
                    value={setting}
                    onChange={e => setSetting(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded px-3 py-2 text-sm text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-cyan-400 uppercase mb-1">
                  Protagonist Species & Background
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Turian', 'Quarian', 'Asari', 'Salarian', 'Human', 'Krogan'] as const).map(spec => (
                    <button
                      key={spec}
                      type="button"
                      onClick={() => setProtagonistSpecies(spec)}
                      className={`py-2 px-3 text-xs font-mono rounded border transition ${
                        protagonistSpecies === spec
                          ? 'border-cyan-400 bg-cyan-950/60 text-cyan-200'
                          : 'border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {spec}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-cyan-400 uppercase mb-1">
                  Core Tactical Conflict / Premise
                </label>
                <textarea
                  rows={3}
                  value={coreConflict}
                  onChange={e => setCoreConflict(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={handleGeneratePlan}
                  className="flex items-center gap-2 px-5 py-2.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs uppercase tracking-wider transition disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  {isGenerating ? 'Synthesizing Blueprint...' : 'Generate Campaign Plan'}
                </button>
              </div>
            </div>
          )}

          {/* STAGE 2: REVIEW PLAN */}
          {stage === 'review_plan' && plan && (
            <div className="space-y-6">
              <div className="bg-slate-950 p-4 rounded border border-slate-800 space-y-2">
                <h3 className="text-sm font-bold text-cyan-300 font-mono uppercase">
                  {plan.manifest?.title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {plan.manifest?.synopsis}
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    Era: {plan.manifest?.era}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    Protagonist: {plan.protagonist?.name} ({plan.protagonist?.species})
                  </span>
                </div>
              </div>

              {/* Major NPCs */}
              <div>
                <h4 className="text-xs font-mono text-cyan-400 uppercase mb-2">
                  Dramatis Personae & Factions
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(plan.majorNPCs || []).map((npc: any, idx: number) => (
                    <div key={idx} className="bg-slate-950/80 p-3 rounded border border-slate-800 text-xs">
                      <div className="font-bold text-slate-200">{npc.name} ({npc.species})</div>
                      <div className="text-[11px] text-cyan-400/80">{npc.role} · {npc.faction}</div>
                      <div className="text-slate-400 mt-1 italic">{npc.personality}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mission Outlines */}
              <div>
                <h4 className="text-xs font-mono text-cyan-400 uppercase mb-2">
                  Mission Progression Graph
                </h4>
                <div className="space-y-2">
                  {(plan.missionOutlines || []).map((m: any, idx: number) => (
                    <div key={idx} className="bg-slate-950/80 p-3 rounded border border-slate-800 text-xs flex items-start gap-3">
                      <span className="text-cyan-400 font-mono font-bold">0{idx + 1}</span>
                      <div>
                        <div className="font-bold text-slate-200">{m.title}</div>
                        <div className="text-slate-400">{m.objective}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">Location: {m.location}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Planned Endings */}
              <div>
                <h4 className="text-xs font-mono text-cyan-400 uppercase mb-2">
                  Authored Branching Endings
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(plan.plannedEndings || []).map((end: any, idx: number) => (
                    <div key={idx} className="bg-slate-950/80 p-3 rounded border border-slate-800 text-xs">
                      <div className="flex items-center gap-2">
                        <Award className="w-3.5 h-3.5 text-amber-400" />
                        <span className="font-bold text-slate-200">{end.title}</span>
                        <span className="text-[10px] font-mono uppercase text-cyan-400/70">[{end.tone}]</span>
                      </div>
                      <p className="text-slate-400 mt-1">{end.summary}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStage('plan')}
                  className="px-4 py-2 rounded text-xs font-mono text-slate-400 hover:text-slate-200"
                >
                  ← Edit Blueprint
                </button>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={handleAssemblePackage}
                  className="flex items-center gap-2 px-5 py-2.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs uppercase tracking-wider transition disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  {isGenerating ? 'Compiling Narrative Graph...' : 'Compile Story Graph & Scenes'}
                </button>
              </div>
            </div>
          )}

          {/* STAGE 3: ASSEMBLE & EXPORT */}
          {stage === 'assemble' && assembledPackage && (
            <div className="space-y-6">
              {/* Validation Banner */}
              {validationReport && (
                <div
                  className={`p-4 rounded border flex items-start gap-3 ${
                    validationReport.valid
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-950/30 border-rose-500/40 text-rose-300'
                  }`}
                >
                  {validationReport.valid ? (
                    <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="text-xs">
                    <div className="font-bold uppercase font-mono">
                      {validationReport.valid
                        ? 'Package Validation Successful — Ready for Deployment'
                        : 'Validation Errors Detected'}
                    </div>
                    <div className="text-slate-300 mt-1">
                      {Object.keys(assembledPackage.scenes).length} scenes compiled with branching choices,
                      skill checks, and deterministic conditions.
                    </div>
                    {validationReport.warnings.length > 0 && (
                      <ul className="mt-2 list-disc list-inside text-amber-300/80 text-[11px]">
                        {validationReport.warnings.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {/* Package Summary Card */}
              <div className="bg-slate-950 p-4 rounded border border-slate-800 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div>
                    <h3 className="font-bold text-sm text-cyan-300">{assembledPackage.manifest.title}</h3>
                    <div className="text-[11px] text-slate-400">ID: {assembledPackage.manifest.id} · v{assembledPackage.manifest.version}</div>
                  </div>
                  <span className="text-xs font-mono px-2.5 py-1 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                    Engine v{assembledPackage.manifest.engineVersion}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                  <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800/80">
                    <span className="text-slate-500 block text-[10px]">SCENES</span>
                    <span className="text-slate-200 font-bold text-sm">{Object.keys(assembledPackage.scenes).length}</span>
                  </div>
                  <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800/80">
                    <span className="text-slate-500 block text-[10px]">LOCATIONS</span>
                    <span className="text-slate-200 font-bold text-sm">{Object.keys(assembledPackage.locations).length}</span>
                  </div>
                  <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800/80">
                    <span className="text-slate-500 block text-[10px]">ENDINGS</span>
                    <span className="text-slate-200 font-bold text-sm">{Object.keys(assembledPackage.endings).length}</span>
                  </div>
                  <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800/80">
                    <span className="text-slate-500 block text-[10px]">STATUS</span>
                    <span className="text-emerald-400 font-bold text-sm">100% OFFLINE</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row items-center gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handleInstallAndPlay}
                  className="w-full sm:w-auto flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs uppercase tracking-wider transition"
                >
                  <Play className="w-4 h-4" />
                  Install & Launch Campaign Now
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJSON}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 font-mono text-xs uppercase tracking-wider border border-slate-700 transition"
                >
                  <Download className="w-4 h-4" />
                  Download Portable JSON (.json)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
