"use client";

import { QueryParam } from "@/components/app/QueryParam";
import { BizEditor } from "@/components/biz/Editor";

export default function EditBusinessInvitation() {
  return <QueryParam name="id" render={(id) => <BizEditor key={id} id={id} />} />;
}
