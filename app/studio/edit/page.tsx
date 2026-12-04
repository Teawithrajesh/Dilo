"use client";

import { QueryParam } from "@/components/app/QueryParam";
import { Builder } from "@/components/invite/Builder";

export default function EditInvitation() {
  return <QueryParam name="id" render={(id) => <Builder id={id} />} />;
}
