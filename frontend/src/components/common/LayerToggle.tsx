import { StatusBadge } from "./StatusBadge";

export function LayerToggle({ title = "LayerToggle", value = "READY" }: { title?: string; value?: string }) {
  return <div className="shared-widget"><strong>{title}</strong><StatusBadge value={value} /></div>;
}
