"use client";

import { useCallback, useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faFutbol, faPlus, faSpinner, faExclamationTriangle, faTrash,
  faPlay, faBan, faClock, faPen, faEye } from
"@fortawesome/free-solid-svg-icons";
import { useMatches } from "@/contexts/MatchesContext";
import { Match, MatchStatus, MatchType, MatchLocation } from "@/features/matches/matches.types";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { canPerformAction } from "@/lib/permissions";
import { useAuth } from "@/contexts/AuthContext";
import { getEffectiveRole } from "@/features/auth/auth.types";
import { confirmAction, notifyError, notifySuccess } from "@/utils/alerts";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DashboardIconButton } from "@/components/dashboard/DashboardIconButton";
import { dashboardSelectClassName } from "@/lib/dashboard-field-classes";
import { cn } from "@/lib/utils";
import { useDashboardRouteCount } from "@/hooks/useDashboardRouteCount";
import { invalidateDashboardNavCountsCache } from "@/lib/dashboard-nav-counts";
import { DashboardStatLine } from "@/components/dashboard/DashboardStatLine";
import {
  DashboardPreviewHost,
  toPreviewRecord,
  type DashboardPreviewState } from
"@/components/dashboard/RecordPreviewModal";

const STATUS_STYLES: Record<MatchStatus, string> = {
  SCHEDULED: "text-blue-400   bg-blue-400/10   border-blue-400/40",
  LIVE: "text-emerald-400 bg-emerald-400/10 border-emerald-400/40 animate-pulse",
  FINISHED: "text-neutral-400 bg-neutral-400/10 border-neutral-400/40",
  CANCELLED: "text-error       bg-error/10       border-error/40",
  POSTPONED: "text-amber-400   bg-amber-400/10   border-amber-400/40"
};

const TYPE_LABEL: Record<MatchType, string> = {
  LEAGUE: "League",
  CUP: "Cup",
  FRIENDLY: "Friendly",
  TOURNAMENT: "Tournament",
  OTHER: "Other",
};

const ALL_STATUSES: Array<MatchStatus | "ALL"> = ["ALL", "SCHEDULED", "LIVE", "FINISHED", "CANCELLED", "POSTPONED"];
const ALL_TYPES: Array<MatchType | "ALL"> = ["ALL", "LEAGUE", "CUP", "FRIENDLY", "TOURNAMENT", "OTHER"];

const EMPTY_FORM = {
  teamId: "",
  opponentName: "",
  type: "LEAGUE" as MatchType,
  matchLocation: "HOME" as MatchLocation,
  scheduledAt: "",
  matchTime: "",
  matchSaison: "",
};

export default function MatchesPage() {
  const { auth } = useAuth();
  const effectiveRole = auth.user ? getEffectiveRole(auth.user) : null;
  const canReadMatches = effectiveRole ? canPerformAction(effectiveRole, 'matches', 'read') : false;
  const canManage = effectiveRole ? canPerformAction(effectiveRole, 'matches', 'update') : false;

  const totalMatches = useDashboardRouteCount("/dashboard/matches");

  const { matchesState, fetchMatches, createMatch, updateMatch, deleteMatch } = useMatches();
  const { matches, isLoading, error } = matchesState;

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<MatchStatus | "ALL">("ALL");
  const [typeFilter, setTypeFilter] = useState<MatchType | "ALL">("ALL");
  const [actionLoading, setActionLoading] = useState<string | null>(null);


  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);


  const [editTarget, setEditTarget] = useState<Match | null>(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
  const [preview, setPreview] = useState<DashboardPreviewState>(null);

  useEffect(() => {
    if (!canReadMatches) return;
    void fetchMatches();
  }, [canReadMatches, fetchMatches]);

  const filtered = matches.filter((m) => {
    const matchesSearch = search === "" || m.opponentName.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "ALL" || m.status === statusFilter;
    const matchesType = typeFilter === "ALL" || m.type === typeFilter;
    return matchesSearch && matchesStatus && matchesType;
  });

  const upcoming = filtered.filter(
    (m) => m.status === "SCHEDULED" || m.status === "LIVE" || m.status === "POSTPONED"
  );
  const past = filtered.filter((m) => m.status === "FINISHED" || m.status === "CANCELLED");

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const teamId = form.teamId.trim();
    if (!teamId) {
      await notifyError("Team required", "Enter the Mongo ObjectId for `team` (see titanos-api match model).");
      return;
    }

    setIsSubmitting(true);
    const payload: Partial<Match> = {
      teamId,
      opponentName: form.opponentName,
      type: form.type,
      matchLocation: form.matchLocation,
      scheduledAt: new Date(form.scheduledAt).toISOString(),
      matchTime: form.matchTime.trim() || undefined,
      matchSaison: form.matchSaison.trim() || undefined,
      status: "SCHEDULED",
    };
    const result = await createMatch(payload);
    setIsSubmitting(false);
    if (!result.success) {
      await notifyError("Failed to schedule fixture", result.error ?? "Validation error — check required fields.");
      return;
    }
    await notifySuccess("Fixture scheduled");
    invalidateDashboardNavCountsCache();
    setForm(EMPTY_FORM);
    setShowCreate(false);
  };

  const openEdit = (match: Match) => {
    setEditTarget(match);
    setEditForm({
      teamId: match.teamId ?? "",
      opponentName: match.opponentName,
      type: match.type,
      matchLocation: match.matchLocation,
      scheduledAt: match.scheduledAt ? match.scheduledAt.slice(0, 16) : "",
      matchTime: match.matchTime ?? "",
      matchSaison: match.matchSaison ?? "",
    });
  };

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editTarget) return;

    setIsSubmittingEdit(true);
    const result = await updateMatch(editTarget._id, {
      teamId: editForm.teamId.trim() || undefined,
      opponentName: editForm.opponentName,
      type: editForm.type,
      matchLocation: editForm.matchLocation,
      scheduledAt: new Date(editForm.scheduledAt).toISOString(),
      matchTime: editForm.matchTime.trim() || undefined,
      matchSaison: editForm.matchSaison.trim() || undefined,
    });
    setIsSubmittingEdit(false);
    if (!result.success) {
      await notifyError("Update failed", result.error ?? "");
      return;
    }
    await notifySuccess("Fixture updated");
    invalidateDashboardNavCountsCache();
    setEditTarget(null);
  };

  const handleDelete = async (id: string) => {
    const confirmed = await confirmAction({
      title: "Remove this fixture?",
      text: "This fixture will be deleted permanently.",
      confirmButtonText: "Delete fixture"
    });
    if (!confirmed) return;
    const result = await deleteMatch(id);
    if (!result.success) {
      await notifyError("Delete failed", result.error ?? "Failed to delete match.");
      return;
    }
    await notifySuccess("Fixture removed");
    invalidateDashboardNavCountsCache();
  };

  const handleAction = async (id: string, action: "start" | "cancel") => {
    setActionLoading(id + action);
    const status: MatchStatus = action === "start" ? "LIVE" : "CANCELLED";
    const result = await updateMatch(id, { status });
      setActionLoading(null);
    if (!result.success) {
      await notifyError(`Failed to ${action} match`, result.error ?? "");
      return;
    }
    await notifySuccess(action === "start" ? "Match marked live" : "Match cancelled");
    void fetchMatches();
  };

  const SelectField = useCallback(({ label, value, onChange, options




  }: {label: string;value: string;onChange: (v: string) => void;options: {value: string;label: string;}[];}) =>
    <div>
      <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
      className={dashboardSelectClassName}>
      
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>,
  []);

  return (
    <RoleGuard route="/dashboard/matches">
      <div className="space-y-8 animate-in fade-in duration-500">

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-outline-variant/30 pb-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <FontAwesomeIcon icon={faFutbol} className="w-6 h-6 text-primary drop-shadow-[0_0_5px_rgba(255,84,80,0.5)]" />
              <h1 className="text-3xl font-headline font-black tracking-tighter uppercase">Matches</h1>
            </div>
            <p className="text-neutral-400 font-body text-xs tracking-widest uppercase">
              TitanOS fixtures — schedule, status, and operational controls
            </p>
            <DashboardStatLine label="Total matches" value={totalMatches} />
          </div>
          {canManage &&
          <DashboardIconButton
            icon={faPlus}
            label="Schedule fixture"
            variant="primarySoft"
            onClick={() => setShowCreate(true)} />

          }
        </div>

        <div className="glass-panel bg-surface-container-low/80 border border-outline-variant/30 p-4 flex flex-col sm:flex-row gap-3 items-end">
          <div className="flex-1">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by opponent name..." />
            
          </div>
          <div>
            <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as MatchStatus | "ALL")}
              className={cn(dashboardSelectClassName, "py-2")}>
              
              {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-1">Type</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as MatchType | "ALL")}
              className={cn(dashboardSelectClassName, "py-2")}>
              
              {ALL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>

        {!canReadMatches &&
          <div className="h-40 flex flex-col items-center justify-center gap-3 bg-surface-container border border-outline-variant/30 rounded">
            <FontAwesomeIcon icon={faExclamationTriangle} className="w-6 h-6 text-neutral-500" />
            <span className="text-neutral-400 font-headline text-xs tracking-widest uppercase">You do not have access to fixtures.</span>
          </div>
        }
        {isLoading &&
          <div className="h-64 flex flex-col items-center justify-center gap-3">
            <FontAwesomeIcon icon={faSpinner} className="w-8 h-8 text-primary animate-spin" />
            <span className="text-neutral-500 font-headline text-xs tracking-widest uppercase">Loading fixtures...</span>
          </div>
        }
        {error &&
          <div className="h-40 flex flex-col items-center justify-center gap-3 bg-surface-container border border-error/30 rounded">
            <FontAwesomeIcon icon={faExclamationTriangle} className="w-6 h-6 text-error" />
            <span className="text-error font-headline text-xs tracking-widest uppercase">{error}</span>
          </div>
        }
        {canReadMatches && !isLoading && !error && filtered.length === 0 &&
          <div className="h-64 flex items-center justify-center bg-surface-container border border-outline-variant/30 rounded">
            <span className="text-neutral-500 font-headline text-xs tracking-widest uppercase">No fixtures found.</span>
          </div>
        }

        {canReadMatches && !isLoading && !error && filtered.length > 0 &&
          <>
            {upcoming.length > 0 &&
              <section className="space-y-3">
                <h2 className="text-[10px] font-bold tracking-[0.2em] text-neutral-400 uppercase">Upcoming & Live</h2>
                <div className="space-y-3">
                  {upcoming.map((match) =>
                    <MatchRow
                      key={match._id}
                      match={match}
                      canManage={canManage}
                      actionLoading={actionLoading}
                onPreview={() =>
                setPreview({
                  title: "Match",
                  record: toPreviewRecord(match),
                  publicHref: `/matches/${match._id}`
                })
                }
                      onEdit={() => openEdit(match)}
                      onStart={() => handleAction(match._id, 'start')}
                      onCancel={() => handleAction(match._id, 'cancel')}
                onDelete={() => handleDelete(match._id)} />

              )}
                </div>
              </section>
          }
            {past.length > 0 &&
              <section className="space-y-3">
                <h2 className="text-[10px] font-bold tracking-[0.2em] text-neutral-400 uppercase">Past Results</h2>
                <div className="space-y-3">
                  {past.map((match) =>
                    <MatchRow
                      key={match._id}
                      match={match}
                      canManage={canManage}
                      actionLoading={actionLoading}
                onPreview={() =>
                setPreview({
                  title: "Match",
                  record: toPreviewRecord(match),
                  publicHref: `/matches/${match._id}`
                })
                }
                      onEdit={() => openEdit(match)}
                      onStart={() => {}}
                      onCancel={() => {}}
                onDelete={() => handleDelete(match._id)} />

              )}
                </div>
              </section>
          }
          </>
        }

        <DashboardPreviewHost preview={preview} onClose={() => setPreview(null)} />

        <Modal
          open={showCreate}
          onClose={() => setShowCreate(false)}
          title="Schedule Fixture"
          description="Add a new match to the fixture list.">
          
          <form onSubmit={handleCreate} className="space-y-4">
            <Input
              label="Team ID (Mongo ObjectId)"
              value={form.teamId}
              onChange={(e) => setForm((prev) => ({ ...prev, teamId: e.target.value }))}
              required
              placeholder="Required — ref: Team document _id"
            />
            <Input
              label="Opponent Name"
              value={form.opponentName}
              onChange={(e) => setForm((prev) => ({ ...prev, opponentName: e.target.value }))}
              required
              placeholder="e.g. FC Barcelona"
            />
            <SelectField
              label="Competition"
              value={form.type}
              onChange={(v) => setForm((prev) => ({ ...prev, type: v as MatchType }))}
              options={[
                { value: "LEAGUE", label: "League" },
                { value: "CUP", label: "Cup" },
                { value: "FRIENDLY", label: "Friendly" },
                { value: "TOURNAMENT", label: "Tournament" },
                { value: "OTHER", label: "Other" },
              ]}
            />
            <SelectField
              label="Venue"
              value={form.matchLocation}
              onChange={(v) => setForm((prev) => ({ ...prev, matchLocation: v as MatchLocation }))}
              options={[
                { value: "HOME", label: "Home" },
                { value: "AWAY", label: "Away" },
                { value: "NEUTRAL", label: "Neutral" },
              ]}
            />
            <Input
              label="Kickoff (local)"
              type="datetime-local"
              value={form.scheduledAt}
              onChange={(e) => setForm((prev) => ({ ...prev, scheduledAt: e.target.value }))}
              required
            />
            <Input
              label="Match time (optional)"
              value={form.matchTime}
              onChange={(e) => setForm((prev) => ({ ...prev, matchTime: e.target.value }))}
              placeholder="e.g. 20:00"
            />
            <Input
              label="Season label (optional)"
              value={form.matchSaison}
              onChange={(e) => setForm((prev) => ({ ...prev, matchSaison: e.target.value }))}
              placeholder="e.g. 2025/26 — maps to matchSaison"
            />
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" className="rounded-none" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-none bg-gradient-to-r from-primary-container to-on-primary-fixed-variant text-on-primary disabled:opacity-60">
                
                {isSubmitting ? "Scheduling..." : "Schedule"}
              </Button>
            </div>
          </form>
        </Modal>

        <Modal
          open={Boolean(editTarget)}
          onClose={() => setEditTarget(null)}
          title="Edit Fixture"
          description="Update fixture details.">
          
          {editTarget &&
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <Input
                label="Team ID (Mongo ObjectId)"
                value={editForm.teamId}
                onChange={(e) => setEditForm((prev) => ({ ...prev, teamId: e.target.value }))}
                placeholder="Team document _id"
              />
              <Input
                label="Opponent Name"
                value={editForm.opponentName}
                onChange={(e) => setEditForm((prev) => ({ ...prev, opponentName: e.target.value }))}
                required
              />
              <SelectField
                label="Competition"
                value={editForm.type}
                onChange={(v) => setEditForm((prev) => ({ ...prev, type: v as MatchType }))}
                options={[
                  { value: "LEAGUE", label: "League" },
                  { value: "CUP", label: "Cup" },
                  { value: "FRIENDLY", label: "Friendly" },
                  { value: "TOURNAMENT", label: "Tournament" },
                  { value: "OTHER", label: "Other" },
                ]}
              />
              <SelectField
                label="Venue"
                value={editForm.matchLocation}
                onChange={(v) => setEditForm((prev) => ({ ...prev, matchLocation: v as MatchLocation }))}
                options={[
                  { value: "HOME", label: "Home" },
                  { value: "AWAY", label: "Away" },
                  { value: "NEUTRAL", label: "Neutral" },
                ]}
              />
              <Input
                label="Kickoff (local)"
                type="datetime-local"
                value={editForm.scheduledAt}
                onChange={(e) => setEditForm((prev) => ({ ...prev, scheduledAt: e.target.value }))}
                required
              />
              <Input
                label="Match time (optional)"
                value={editForm.matchTime}
                onChange={(e) => setEditForm((prev) => ({ ...prev, matchTime: e.target.value }))}
              />
              <Input
                label="Season label (optional)"
                value={editForm.matchSaison}
                onChange={(e) => setEditForm((prev) => ({ ...prev, matchSaison: e.target.value }))}
              />
            
              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="ghost" className="rounded-none" onClick={() => setEditTarget(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmittingEdit}
                className="rounded-none bg-gradient-to-r from-primary-container to-on-primary-fixed-variant text-on-primary disabled:opacity-60">
                
                  {isSubmittingEdit ? "Saving..." : "Save"}
                </Button>
              </div>
            </form>
          }
        </Modal>

      </div>
    </RoleGuard>);

}



interface MatchRowProps {
  match: Match;
  canManage: boolean;
  actionLoading: string | null;
  onPreview: () => void;
  onEdit: () => void;
  onStart: () => void;
  onCancel: () => void;
  onDelete: () => void;
}

function MatchRow({ match, canManage, actionLoading, onPreview, onEdit, onStart, onCancel, onDelete }: MatchRowProps) {
  return (
    <div className="bg-surface-container border border-outline-variant/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group hover:border-primary/40 transition-colors">
      <div className="flex items-center gap-4 min-w-0">
        <span className={`text-[10px] font-bold px-2 py-1 border rounded uppercase tracking-widest shrink-0 ${STATUS_STYLES[match.status]}`}>
          {match.status}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-headline font-bold uppercase tracking-wide text-on-surface truncate">
            {match.matchLocation === "AWAY" ? "@" : "vs"} {match.opponentName}
          </p>
          <p className="text-[10px] text-neutral-500 uppercase tracking-widest mt-0.5">
            {TYPE_LABEL[match.type]} · {match.matchLocation}
            {match.matchSaison ? ` · ${match.matchSaison}` : ""} ·{" "}
            {new Date(match.scheduledAt).toLocaleDateString()}{" "}
            {new Date(match.scheduledAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-neutral-500 shrink-0">
        <FontAwesomeIcon icon={faFutbol} className="w-3 h-3" />
        <span>{match.matchScore != null ? `${match.matchScore} goals` : "—"}</span>
      </div>

        <div className="flex items-center gap-2 shrink-0">
        <DashboardIconButton
          type="button"
          icon={faEye}
          label="Preview"
          variant="rowPreview"
          onClick={onPreview} />
        
        {canManage ?
        <>
          {match.status === 'SCHEDULED' &&
            <button
              onClick={onStart}
              disabled={actionLoading === match._id + 'start'}
            className="flex items-center gap-1.5 rounded-none border border-emerald-500/30 bg-emerald-500/[0.08] px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-200/95 transition-colors hover:border-emerald-400/45 hover:bg-emerald-500/[0.14] disabled:opacity-50">
            
              {actionLoading === match._id + 'start' ?
            <FontAwesomeIcon icon={faSpinner} className="w-3 h-3 animate-spin" /> :
            <FontAwesomeIcon icon={faPlay} className="w-3 h-3" />}
              Start
            </button>
          }
          {(match.status === 'SCHEDULED' || match.status === 'LIVE') &&
            <button
              onClick={onCancel}
              disabled={actionLoading === match._id + 'cancel'}
            className="flex items-center gap-1.5 rounded-none border border-amber-500/30 bg-amber-500/[0.08] px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-amber-200/95 transition-colors hover:border-amber-400/45 hover:bg-amber-500/[0.14] disabled:opacity-50">
            
              {actionLoading === match._id + 'cancel' ?
            <FontAwesomeIcon icon={faSpinner} className="w-3 h-3 animate-spin" /> :
            <FontAwesomeIcon icon={faClock} className="w-3 h-3" />}
              Cancel
            </button>
          }
          <button
            type="button"
            onClick={onEdit}
            aria-label="Edit"
            title="Edit"
            className="inline-flex h-9 w-9 items-center justify-center rounded-none border border-transparent text-on-surface-variant transition-colors hover:border-outline/50 hover:bg-white/[0.05] hover:text-on-background">
            
            <FontAwesomeIcon icon={faPen} className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={match.status === "CANCELLED" ? "Delete" : "Cancel match"}
            title={match.status === "CANCELLED" ? "Delete" : "Cancel match"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-none border border-transparent text-error transition-colors hover:border-error/30 hover:bg-error-container/[0.12] hover:text-on-error-container">
            
            <FontAwesomeIcon icon={match.status === "CANCELLED" ? faTrash : faBan} className="w-3.5 h-3.5" />
          </button>
          </> :
        null}
        </div>
    </div>);

}
