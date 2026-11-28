import { createFileRoute } from "@tanstack/react-router";
import { DocList, docHead } from "@/components/rf/DocList";

export const Route = createFileRoute("/dokumentumok/gyartmanylapok")({
  head: () => docHead("gyartmanylapok"),
  component: () => <DocList t="gyartmanylapok" />,
});
