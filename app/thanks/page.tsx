"use client";

import { QueryParam } from "@/components/app/QueryParam";
import { ThankYouView } from "@/components/app/ThankYouView";

export default function ThanksPage() {
  return <QueryParam name="wish" render={(id) => <ThankYouView wishId={id} />} />;
}
