"use client";

import { QueryParam } from "@/components/app/QueryParam";
import { TemplateEditor } from "@/components/templates/TemplateEditor";

export default function EditTemplate() {
  return <QueryParam name="id" render={(id) => <TemplateEditor id={id} />} />;
}
