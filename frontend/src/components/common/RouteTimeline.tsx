import { StatusBadge } from "./StatusBadge";

export function RouteTimeline({ title = "RouteTimeline", value = "READY" }: { title?: string; value?: string }) {
  return <div className="shared-widget"><strong>{title}</strong><StatusBadge value={value} /></div>;
}
