"use client";

import { useEffect } from "react";

// Email links (reset password, verify email) must land on /auth/confirm/. If Supabase sends the person to another
// page instead (e.g. the home page, when the link's address is not on Supabase's allowed list), forward them there
// with the same #access_token… or #error… part, so "Choose a new password" still opens.
export function AuthLinkForward() {
  useEffect(() => {
    const h = window.location.hash;
    if (window.location.pathname.startsWith("/auth/confirm")) return;
    if (/[#&](access_token|error_code)=/.test(h)) window.location.replace(`/auth/confirm/${h}`);
  }, []);
  return null;
}
