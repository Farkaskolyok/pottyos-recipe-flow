import { createFileRoute } from "@tanstack/react-router";
import { DocList, docHead } from "@/components/rf/DocList";

export const Route = createFileRoute("/dokumentumok/egyeb")({
  head: () => docHead("egyeb"),
  component: () => <DocList t="egyeb" />,
});
