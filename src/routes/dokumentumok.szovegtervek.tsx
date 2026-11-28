import { createFileRoute } from "@tanstack/react-router";
import { DocList, docHead } from "@/components/rf/DocList";

export const Route = createFileRoute("/dokumentumok/szovegtervek")({
  head: () => docHead("szovegtervek"),
  component: () => <DocList t="szovegtervek" />,
});
