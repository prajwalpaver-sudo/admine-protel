import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { HelpCircle, MessageSquare, Pencil, Plus, Sparkles, ThumbsDown, ThumbsUp, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/portal/PageHeader";
import Panel from "@/components/portal/Panel";
import StatCard from "@/components/dashboard/StatCard";
import StatusBadge from "@/components/portal/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "@/components/portal/States";
import KnowledgeDialog from "@/components/ai/KnowledgeDialog";
import { Button } from "@/components/ui/button";
import useServerData from "@/hooks/useServerData";
import { deleteKnowledgeFn, getAIOverviewFn, listKnowledgeFn } from "@/lib/portal-fns";

export const Route = createFileRoute("/_authed/ai-assistant")({
  ssr: false,
  head: () => ({ title: "AI Assistant · SmartCity Connect", meta: [{ title: "AI Assistant · SmartCity Connect" }] }),
  component: AIAssistantPage,
});

function AIAssistantPage() {
  const overview = useServerData(getAIOverviewFn);
  const knowledge = useServerData(listKnowledgeFn);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const stats = overview.data?.stats;

  const remove = async (entry) => {
    try {
      await deleteKnowledgeFn({ data: { id: entry.id } });
      toast.success("Entry removed");
      knowledge.reload();
      overview.reload();
    } catch (err) {
      toast.error(err?.message || "Could not remove the entry");
    }
  };

  return (
    <>
      <PageHeader
        title="AI assistant"
        description="The resident assistant answers only from verified city information. Review what residents ask and keep the knowledge base accurate."
      >
        <Button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Add verified information
        </Button>
      </PageHeader>

      {overview.loading ? (
        <Panel>
          <LoadingState label="Loading assistant activity…" />
        </Panel>
      ) : overview.error ? (
        <Panel>
          <ErrorState message={overview.error} onRetry={overview.reload} />
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Questions asked" value={stats.totalQuestions} hint="From the resident app" icon={MessageSquare} tone="blue" />
            <StatCard label="Answered" value={stats.answered} hint="Answered from verified info" icon={Sparkles} tone="green" />
            <StatCard label="Unanswered" value={stats.unanswered} hint="Need official information" icon={HelpCircle} tone="orange" />
            <StatCard
              label="Helpful feedback"
              value={`${stats.helpful}/${stats.helpful + stats.notHelpful}`}
              hint="Resident ratings"
              icon={ThumbsUp}
              tone="violet"
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Panel title="Language usage" description="Questions by language">
              <div className="space-y-3">
                {[
                  { label: "English", value: stats.english },
                  { label: "Kannada", value: stats.kannada },
                ].map((row) => {
                  const total = stats.english + stats.kannada || 1;
                  return (
                    <div key={row.label}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="font-medium text-foreground">{row.label}</span>
                        <span className="text-muted-foreground">{row.value}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${(row.value / total) * 100}%` }} />
                      </div>
                    </div>
                  );
                })}
                <p className="pt-1 text-[11px] text-muted-foreground">
                  {stats.knowledgePublished} verified answers published · {stats.knowledgeDrafts} drafts
                </p>
              </div>
            </Panel>

            <Panel title="Unanswered questions" description="Add verified information to close these gaps" className="lg:col-span-2">
              {!overview.data.unanswered.length ? (
                <EmptyState title="No open gaps" description="Every recent question was answered from verified information." />
              ) : (
                <ul className="space-y-2">
                  {overview.data.unanswered.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm text-foreground">{item.question}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {item.language === "kn" ? "Kannada" : "English"} ·{" "}
                          {new Date(item.created_date).toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            timeZone: "UTC",
                          })}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditing({ question: item.question, answer: "", language: item.language });
                          setOpen(true);
                        }}
                      >
                        Add answer
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Panel title="Resident feedback" description="Recent ratings on answers" className="lg:col-span-1">
              {!overview.data.feedback.length ? (
                <EmptyState title="No feedback yet" description="Resident ratings will appear here." />
              ) : (
                <ul className="space-y-3">
                  {overview.data.feedback.map((item) => (
                    <li key={item.id} className="rounded-lg border border-border p-2.5">
                      <div className="flex items-start gap-2">
                        {item.feedback === "helpful" ? (
                          <ThumbsUp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        ) : (
                          <ThumbsDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
                        )}
                        <div className="min-w-0">
                          <p className="line-clamp-2 text-xs text-foreground">{item.question}</p>
                          {item.comment && (
                            <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">“{item.comment}”</p>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel
              title="Verified information"
              description="Only these answers may be used by the assistant"
              className="lg:col-span-2"
            >
              {knowledge.loading ? (
                <LoadingState label="Loading knowledge base…" />
              ) : knowledge.error ? (
                <ErrorState message={knowledge.error} onRetry={knowledge.reload} />
              ) : !knowledge.data?.entries?.length ? (
                <EmptyState
                  title="No verified information yet"
                  description="Add official answers so the assistant never has to guess."
                  action={<Button size="sm" onClick={() => setOpen(true)}>Add entry</Button>}
                />
              ) : (
                <div className="-mx-5 overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead>
                      <tr className="border-y border-border bg-muted/40 text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                        <th className="px-5 py-2.5 font-semibold">Question</th>
                        <th className="px-3 py-2.5 font-semibold">Topic</th>
                        <th className="px-3 py-2.5 font-semibold">Language</th>
                        <th className="px-3 py-2.5 font-semibold">Status</th>
                        <th className="px-5 py-2.5 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {knowledge.data.entries.map((entry) => (
                        <tr key={entry.id} className="border-b border-border/70 align-top hover:bg-muted/30">
                          <td className="max-w-[300px] px-5 py-3">
                            <p className="font-medium text-foreground">{entry.question}</p>
                            <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{entry.answer}</p>
                          </td>
                          <td className="px-3 py-3 text-xs text-muted-foreground">{entry.category || "General"}</td>
                          <td className="px-3 py-3 text-xs text-muted-foreground">
                            {entry.language === "kn" ? "Kannada" : entry.language === "en" ? "English" : "Both"}
                          </td>
                          <td className="px-3 py-3">
                            <StatusBadge status={entry.status || "draft"} />
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex justify-end">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setEditing(entry);
                                  setOpen(true);
                                }}
                                aria-label="Edit entry"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-red-600 hover:text-red-700"
                                onClick={() => remove(entry)}
                                aria-label="Delete entry"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </div>
        </>
      )}

      <KnowledgeDialog
        open={open}
        onOpenChange={setOpen}
        entry={editing}
        onSaved={() => {
          knowledge.reload();
          overview.reload();
        }}
      />
    </>
  );
}