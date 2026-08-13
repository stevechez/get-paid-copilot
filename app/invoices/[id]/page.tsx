import { notFound } from "next/navigation";
import { getScenario } from "@/lib/demo/data";
import { InvoiceWorkspace } from "./invoice-workspace";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const scenario = getScenario(id);

  if (!scenario) {
    notFound();
  }

  return <InvoiceWorkspace scenario={scenario} />;
}
