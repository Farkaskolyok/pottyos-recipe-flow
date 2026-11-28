import { createFileRoute } from "@tanstack/react-router";
import { DocList, docHead } from "@/components/rf/DocList";

export const Route = createFileRoute("/dokumentumok/specifikaciok")({
  head: () => docHead("specifikaciok"),
  component: () => <DocList t="specifikaciok" />,
});
