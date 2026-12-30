"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ApiEnvelope, AdminUserDetail } from "@/types/admin-user.types";
import type {
  AdminHighlight,
  AdminHighlightData,
} from "@/types/admin-highlight.types";
import { AccountAvatar } from "./AccountAvatar";
import { ConfirmationModal } from "./ConfirmationModal";
import { HighlightVideoCard } from "./HighlightVideoCard";
type Action =
  | "archive"
  | "restore"
  | "restrict_visibility"
  | "publish_public"
  | "followers_only"
  | "disable_comments"
  | "enable_comments";
const copy: Record<
  Action,
  {
    label: string;
    title: string;
    description: string;
    tone: "danger" | "warning" | "neutral";
  }
> = {
  archive: {
    label: "Archive highlight",
    title: "Archive this highlight?",
    description:
      "The highlight will leave published surfaces but remain recoverable.",
    tone: "danger",
  },
  restore: {
    label: "Restore highlight",
    title: "Restore this highlight?",
    description:
      "The highlight will return to published status using its current visibility.",
    tone: "warning",
  },
  restrict_visibility: {
    label: "Make private",
    title: "Make this highlight private?",
    description: "Only the owner will retain access to this highlight.",
    tone: "danger",
  },
  publish_public: {
    label: "Make public",
    title: "Make this highlight public?",
    description:
      "The highlight will become publicly discoverable if it is published.",
    tone: "warning",
  },
  followers_only: {
    label: "Followers only",
    title: "Limit this highlight to followers?",
    description: "Only the owner and followers will be able to access it.",
    tone: "warning",
  },
  disable_comments: {
    label: "Disable comments",
    title: "Disable comments?",
    description:
      "New comments will be blocked while existing comments remain auditable.",
    tone: "warning",
  },
  enable_comments: {
    label: "Enable comments",
    title: "Enable comments?",
    description: "Users will be able to add new text comments again.",
    tone: "neutral",
  },
};
export function HighlightsPage() {
  const [data, setData] = useState<AdminHighlightData | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState<string | null>(null),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState("all"),
    [visibility, setVisibility] = useState("all"),
    [health, setHealth] = useState("all"),
    [open, setOpen] = useState<string | null>(null),
    [pending, setPending] = useState<{
      item: AdminHighlight;
      action: Action;
    } | null>(null),
    [reason, setReason] = useState(""),
    [acting, setActing] = useState(false),
    [actionError, setActionError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/content/highlights", {
          cache: "no-store",
        }),
        payload = await response.json();
      if (!response.ok || !payload.success)
        throw new Error(
          payload.error?.message ?? "Highlights could not be loaded.",
        );
      setData((payload as ApiEnvelope<AdminHighlightData>).data);
      setError(null);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Highlights could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);
  const items = useMemo(
    () =>
      data?.items.filter((item) => {
        const term = search.trim().toLowerCase();
        return (
          (status === "all" || item.status === status) &&
          (visibility === "all" || item.visibility === visibility) &&
          (health === "all" ||
            (health === "processing"
              ? !item.processing.ready
              : health === "reported"
                ? item.stats.reports > 0
                : health === "ai_failed"
                  ? item.ai_history[0]?.status === "failed"
                  : true)) &&
          (!term ||
            [
              item.caption,
              item.highlight_id,
              item.owner?.full_name,
              item.owner?.username,
              ...item.tags,
            ].some((value) => value?.toLowerCase().includes(term)))
        );
      }) ?? [],
    [data, health, search, status, visibility],
  );
  function choose(item: AdminHighlight, action: Action) {
    setPending({ item, action });
    setReason("");
    setActionError(null);
  }
  async function act() {
    if (!pending || reason.trim().length < 5) return;
    setActing(true);
    setActionError(null);
    try {
      const response = await fetch("/api/admin/content/highlights/actions", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-csrf-token": csrf(),
          },
          body: JSON.stringify({
            highlight_id: pending.item.highlight_id,
            action: pending.action,
            reason: reason.trim(),
          }),
        }),
        payload = await response.json();
      if (!response.ok || !payload.success)
        throw new Error(payload.error?.message ?? "Highlight action failed.");
      setPending(null);
      setReason("");
      await load();
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : "Highlight action failed.",
      );
    } finally {
      setActing(false);
    }
  }
  if (loading && !data) return <Skeleton />;
  if (error && !data)
    return (
      <ErrorState
        message={error}
        retry={() => {
          setLoading(true);
          void load();
        }}
      />
    );
  if (!data) return null;
  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <header className="flex flex-col justify-between gap-4 rounded-2xl bg-[#07132F] p-5 text-white lg:flex-row lg:items-end lg:p-7">
        <div>
          <p className="m-0 text-sm font-extrabold uppercase tracking-[.14em] text-[#F0C400]">
            Content operations
          </p>
          <h1 className="mb-2 mt-2 text-3xl font-extrabold sm:text-4xl">
            Highlights and media
          </h1>
          <p className="m-0 max-w-3xl text-base leading-7 text-slate-300">
            Operate every ProvPlay highlight across playback, processing,
            visibility, engagement, reports, AI analysis, comments, and archive
            lifecycle.
          </p>
          <p className="mb-0 mt-3 text-sm text-slate-400">
            Updated {date(data.generated_at)}
          </p>
        </div>
        <button className="button button--primary" onClick={() => void load()}>
          Refresh catalogue
        </button>
      </header>
      {error ? (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-base">
          Latest refresh failed: {error}
        </div>
      ) : null}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-7">
        <Metric label="Total" value={data.summary.total} />
        <Metric label="Published" value={data.summary.published} />
        <Metric label="Archived" value={data.summary.archived} />
        <Metric label="Public" value={data.summary.public} />
        <Metric label="Processing" value={data.summary.processing} warn />
        <Metric label="Reported" value={data.summary.reported} danger />
        <Metric label="Total views" value={data.summary.total_views} />
      </section>
      <section className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-2 xl:grid-cols-[1fr_repeat(3,210px)]">
        <Field label="Search media">
          <input
            className="control"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Caption, creator, tag, highlight ID…"
            type="search"
            value={search}
          />
        </Field>
        <Field label="Lifecycle">
          <select
            className="control"
            onChange={(event) => setStatus(event.target.value)}
            value={status}
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </Field>
        <Field label="Visibility">
          <select
            className="control"
            onChange={(event) => setVisibility(event.target.value)}
            value={visibility}
          >
            <option value="all">All visibility</option>
            <option value="public">Public</option>
            <option value="followers_only">Followers only</option>
            <option value="private">Private</option>
          </select>
        </Field>
        <Field label="Operational health">
          <select
            className="control"
            onChange={(event) => setHealth(event.target.value)}
            value={health}
          >
            <option value="all">All media</option>
            <option value="processing">Still processing</option>
            <option value="reported">Reported</option>
            <option value="ai_failed">AI failed</option>
          </select>
        </Field>
        <p className="m-0 text-sm text-slate-500 xl:col-span-4">
          {items.length} of {data.summary.total} highlights match
        </p>
      </section>
      <section className="grid gap-5 xl:grid-cols-2">
        {items.map((item) => (
          <Highlight
            item={item}
            expanded={open === item.highlight_id}
            key={item.highlight_id}
            toggle={() =>
              setOpen(open === item.highlight_id ? null : item.highlight_id)
            }
            choose={choose}
          />
        ))}
      </section>
      {!items.length ? (
        <Empty text="No highlights match these filters." />
      ) : null}
      <ConfirmationModal
        confirmLabel={pending ? copy[pending.action].label : "Confirm"}
        description={pending ? copy[pending.action].description : ""}
        disabled={reason.trim().length < 5}
        error={actionError}
        loading={acting}
        onCancel={() => {
          if (!acting) setPending(null);
        }}
        onConfirm={() => void act()}
        open={Boolean(pending)}
        title={pending ? copy[pending.action].title : "Confirm action"}
        tone={pending ? copy[pending.action].tone : "warning"}
      >
        <label className="grid gap-2 text-sm font-bold text-slate-700">
          Administrative reason
          <textarea
            autoFocus
            className="min-h-28 rounded-xl border border-slate-300 p-3 text-base font-normal"
            onChange={(event) => setReason(event.target.value)}
            placeholder="Record why this lifecycle or visibility change is required"
            value={reason}
          />
        </label>
      </ConfirmationModal>
    </div>
  );
}
function Highlight({
  item,
  expanded,
  toggle,
  choose,
}: {
  item: AdminHighlight;
  expanded: boolean;
  toggle: () => void;
  choose: (item: AdminHighlight, action: Action) => void;
}) {
  return (
    <article
      className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${item.stats.reports ? "border-red-200" : "border-slate-200"}`}
    >
      <HighlightVideoCard
        highlight={item as unknown as AdminUserDetail["highlights"][number]}
        playerName={item.owner?.full_name ?? "ProvPlay user"}
      />
      <div className="border-t border-slate-200 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {item.owner ? (
            <div className="flex items-center gap-2">
              <AccountAvatar
                className="size-9 text-xs"
                name={item.owner.full_name}
                sizes="36px"
                src={item.owner.avatar_url}
              />
              <div>
                <Link
                  className="text-sm font-bold hover:underline"
                  href={`/users/${item.owner.user_id}`}
                >
                  {item.owner.full_name}
                </Link>
                <span className="block text-xs text-slate-500">
                  @{item.owner.username}
                </span>
              </div>
            </div>
          ) : (
            <span className="text-sm text-red-700">Owner unavailable</span>
          )}
          <div className="flex flex-wrap gap-2">
            <Badge value={item.status} />
            <Badge value={item.visibility} />
            {item.stats.reports ? (
              <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">
                {item.stats.reports} reports
              </span>
            ) : null}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2">
          <Small label="Views" value={item.stats.views} />
          <Small label="Likes" value={item.stats.likes} />
          <Small label="Comments" value={item.stats.comments} />
          <Small label="Shares" value={item.stats.shares} />
        </div>
        <button
          className="button button--secondary mt-4 w-full"
          onClick={toggle}
        >
          {expanded ? "Hide operations" : "Open media operations"}
        </button>
        {expanded ? (
          <div className="mt-4 space-y-4 border-t border-slate-200 pt-4">
            <Panel title="Processing and AI">
              <Key
                label="Playback"
                value={item.processing.ready ? "Ready" : "Processing or failed"}
              />
              <Key label="Upload ID" value={item.processing.upload_id} />
              <Key
                label="Latest AI run"
                value={
                  item.ai_history[0]
                    ? `${friendly(item.ai_history[0].status)} · attempt ${item.ai_history[0].attempt}${item.ai_history[0].error_message ? ` · ${item.ai_history[0].error_message}` : ""}`
                    : "No AI history"
                }
              />
            </Panel>
            <Panel title="Lifecycle controls">
              <div className="flex flex-wrap gap-2">
                <button
                  className="button button--secondary"
                  onClick={() =>
                    choose(
                      item,
                      item.status === "archived" ? "restore" : "archive",
                    )
                  }
                >
                  {item.status === "archived" ? "Restore" : "Archive"}
                </button>
                {item.visibility !== "private" ? (
                  <button
                    className="button button--secondary"
                    onClick={() => choose(item, "restrict_visibility")}
                  >
                    Make private
                  </button>
                ) : null}
                {item.visibility !== "followers_only" ? (
                  <button
                    className="button button--secondary"
                    onClick={() => choose(item, "followers_only")}
                  >
                    Followers only
                  </button>
                ) : null}
                {item.visibility !== "public" ? (
                  <button
                    className="button button--secondary"
                    onClick={() => choose(item, "publish_public")}
                  >
                    Make public
                  </button>
                ) : null}
                <button
                  className="button button--secondary"
                  onClick={() =>
                    choose(
                      item,
                      item.allow_comments
                        ? "disable_comments"
                        : "enable_comments",
                    )
                  }
                >
                  {item.allow_comments ? "Disable comments" : "Enable comments"}
                </button>
                {item.stats.reports ? (
                  <Link
                    className="button button--secondary"
                    href="/moderation/content"
                  >
                    Open moderation queue
                  </Link>
                ) : null}
              </div>
            </Panel>
            {item.latest_admin_decision ? (
              <Panel title="Latest administrative decision">
                <strong>{friendly(item.latest_admin_decision.action)}</strong>
                <p className="mb-1 mt-2 text-base text-slate-700">
                  {item.latest_admin_decision.reason}
                </p>
                <span className="text-sm text-slate-500">
                  {item.latest_admin_decision.admin_id} ·{" "}
                  {date(item.latest_admin_decision.created_at)}
                </span>
              </Panel>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}
function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <h3 className="mb-3 mt-0 text-lg">{title}</h3>
      {children}
    </section>
  );
}
function Metric({
  label,
  value,
  warn = false,
  danger = false,
}: {
  label: string;
  value: number;
  warn?: boolean;
  danger?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border bg-white p-4 ${danger && value ? "border-red-200" : warn && value ? "border-amber-300" : "border-slate-200"}`}
    >
      <span className="text-sm font-bold text-slate-500">{label}</span>
      <strong
        className={`mt-2 block text-3xl ${danger && value ? "text-red-700" : warn && value ? "text-amber-800" : "text-[#0F1F42]"}`}
      >
        {value.toLocaleString()}
      </strong>
    </div>
  );
}
function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-bold text-slate-600">
      <span>{label}</span>
      {children}
    </label>
  );
}
function Badge({ value }: { value: string }) {
  return (
    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
      {friendly(value)}
    </span>
  );
}
function Small({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-slate-50 p-2 text-center">
      <strong className="block text-lg">{value.toLocaleString()}</strong>
      <span className="text-xs text-slate-500">{label}</span>
    </div>
  );
}
function Key({ label, value }: { label: string; value: string }) {
  return (
    <div className="mb-2">
      <span className="text-sm font-bold text-slate-500">{label}</span>
      <span className="ml-2 break-all text-sm text-slate-800">{value}</span>
    </div>
  );
}
function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-base text-slate-500">
      {text}
    </div>
  );
}
function Skeleton() {
  return (
    <div className="mx-auto max-w-[1600px] animate-pulse space-y-5">
      <div className="h-52 rounded-2xl bg-slate-200" />
      <div className="h-96 rounded-2xl bg-slate-200" />
    </div>
  );
}
function ErrorState({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  return (
    <div className="grid min-h-[65vh] place-items-center">
      <div className="max-w-lg rounded-2xl border border-red-200 bg-white p-8 text-center">
        <h1 className="text-2xl">Highlights could not be loaded</h1>
        <p className="text-base text-slate-600">{message}</p>
        <button className="button button--primary" onClick={retry}>
          Try again
        </button>
      </div>
    </div>
  );
}
function friendly(value: unknown) {
  const label = value === null || value === undefined || value === "" ? "Unknown" : String(value);
  return label.replaceAll("_", " ").replace(/\b\w/g, (l) => l.toUpperCase());
}
function date(value: string) {
  return new Intl.DateTimeFormat("en-GH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
function csrf() {
  return (
    document.cookie
      .split(";")
      .map((x) => x.trim())
      .find((x) => x.startsWith("provplay_admin_csrf="))
      ?.split("=")
      .slice(1)
      .join("=") ?? ""
  );
}
