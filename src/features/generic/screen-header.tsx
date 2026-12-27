import type { ReactNode } from "react";

import { PageHeader } from "@/components/omni/primitives";
import { getEnvironment, type Section } from "@/lib/registry/environments";

export function ScreenHeader({ section, actions }: { section: Section; actions?: ReactNode }) {
  const environment = getEnvironment(section.env);
  return (
    <PageHeader
      eyebrow={`${environment?.name ?? ""} · ${section.featureId}`}
      title={section.title}
      summary={section.summary}
      status={section.status}
      actions={actions}
    />
  );
}
