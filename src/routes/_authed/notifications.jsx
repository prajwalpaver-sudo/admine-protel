import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/portal/PageHeader";
import Panel from "@/components/portal/Panel";
import StatusBadge from "@/components/portal/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "@/components/portal/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import useServerData from "@/hooks/useServerData";
import { getReferenceDataFn, listNotificationsFn, sendNotificationFn } from "@/lib/portal-fns";
import { CHANNELS, channelLabel } from "@/lib/labels";

export const Route = createFileRoute("/_authed/notifications")({
  ssr: false,
  head: () => ({ meta: [{ title: "Notifications · SmartCity Connect" }] }),
  component: NotificationsPage,
});

const CHANNEL_NOTES = {
  in_app:
    "Published instantly to the resident website and app. Residents see it in their notification feed.",
  push:
    "Push delivery needs the resident mobile app published with push credentials. Sending records the message and reports the real delivery status.",
  whatsapp:
    "Sent through the official WhatsApp Business API. Requires the access token and phone number ID to be configured for this app.",
};

function NotificationsPage() {
  const reference = useServerData(getReferenceDataFn);
  const notifications = useServerData(listNotificationsFn);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [channel, setChannel] = useState("in_app");
  const [wardIds, setWardIds] = useState([]);
  const [sending, setSending] = useState(false);

  const wards = reference.data?.wards || [];

  const toggleWard = (id) =>
    setWardIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));

  const submit = async () => {
    if (!title.trim() || !message.trim()) return toast.error("Add a title and a message");
    setSending(true);
    try {
      const result = await sendNotificationFn({ data: { title, message, channel, ward_ids: wardIds } });
      if (result.status === "sent") toast.success("Notification published");
      else if (result.status === "not_connected") toast.warning(result.failure_reason);
      else toast.error(result.failure_reason || "Notification could not be delivered");
      setTitle("");
      setMessage("");
      setWardIds([]);
      notifications.reload();
    } catch (err) {
      toast.error(err?.message || "Could not send the notification");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Broadcast messages to residents by ward, with the real delivery status of every send."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title="Compose notification" className="lg:col-span-2" bodyClassName="space-y-3">
          <div>
            <Label htmlFor="notif-title">Title</Label>
            <Input
              id="notif-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Water supply restored in Ward 4"
              className="mt-1.5"
            />
          </div>

          <div>
            <Label htmlFor="notif-message">Message</Label>
            <textarea
              id="notif-message"
              rows={4}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Write the message residents will receive."
              className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/40"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="notif-channel">Channel</Label>
              <select
                id="notif-channel"
                value={channel}
                onChange={(event) => setChannel(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring/40"
              >
                {CHANNELS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Audience</Label>
              <div className="mt-1.5 grid max-h-32 gap-1 overflow-y-auto rounded-md border border-border p-2">
                <p className="px-1 text-[11px] text-muted-foreground">
                  Leave empty to notify all wards.
                </p>
                {wards.map((ward) => (
                  <label
                    key={ward.id}
                    className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-xs hover:bg-muted"
                  >
                    <input
                      type="checkbox"
                      checked={wardIds.includes(ward.id)}
                      onChange={() => toggleWard(ward.id)}
                      className="h-3.5 w-3.5 rounded border-input accent-[hsl(221_83%_53%)]"
                    />
                    Ward {ward.ward_number} · {ward.name}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <p className="flex items-start gap-1.5 rounded-md bg-blue-50 px-3 py-2 text-[11px] leading-relaxed text-blue-800">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {CHANNEL_NOTES[channel]}
          </p>

          <div className="flex justify-end">
            <Button onClick={submit} disabled={sending}>
              {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
              Send notification
            </Button>
          </div>
        </Panel>

        <Panel title="Preview" description="How residents receive this message">
          <div className="rounded-xl border border-border bg-muted/30 p-3">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-[11px] font-bold text-white">
                SC
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">SmartCity Connect</p>
                <p className="text-[10px] text-muted-foreground">
                  {channelLabel(channel)} · {wardIds.length ? `${wardIds.length} ward(s)` : "All wards"}
                </p>
              </div>
            </div>
            <p className="mt-3 text-sm font-semibold text-foreground">{title || "Notification title"}</p>
            <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
              {message || "Your message will appear here."}
            </p>
          </div>
        </Panel>
      </div>

      <div className="mt-4">
        <Panel title="Delivery history" description="Every notification and its real delivery result">
          {notifications.loading ? (
            <LoadingState label="Loading notifications…" />
          ) : notifications.error ? (
            <ErrorState message={notifications.error} onRetry={notifications.reload} />
          ) : !notifications.data?.length ? (
            <EmptyState title="No notifications sent yet" description="Sent notifications appear here with their delivery status." />
          ) : (
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="border-y border-border bg-muted/40 text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th className="px-5 py-2.5 font-semibold">Notification</th>
                    <th className="px-3 py-2.5 font-semibold">Channel</th>
                    <th className="px-3 py-2.5 font-semibold">Audience</th>
                    <th className="px-3 py-2.5 font-semibold">Delivered</th>
                    <th className="px-3 py-2.5 font-semibold">Status</th>
                    <th className="px-5 py-2.5 text-right font-semibold">Sent</th>
                  </tr>
                </thead>
                <tbody>
                  {notifications.data.map((notification) => (
                    <tr key={notification.id} className="border-b border-border/70 align-top hover:bg-muted/30">
                      <td className="max-w-[280px] px-5 py-3">
                        <p className="font-semibold text-foreground">{notification.title}</p>
                        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{notification.message}</p>
                        {notification.failure_reason && (
                          <p className="mt-1 text-[11px] text-red-600">{notification.failure_reason}</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
                        {channelLabel(notification.channel)}
                      </td>
                      <td className="px-3 py-3 text-xs text-muted-foreground">{notification.audience_label}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
                        {notification.delivered_count || 0} / {notification.recipient_count || 0}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={notification.status} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right text-xs text-muted-foreground">
                        {notification.sent_at
                          ? new Date(notification.sent_at).toLocaleString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                              timeZone: "UTC",
                            })
                          : "—"}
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
  );
}