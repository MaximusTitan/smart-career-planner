"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Guide } from "@/components/guide/Guide";
import { Landing } from "@/components/Landing";
import { Loading } from "@/components/Loading";
import { VersionChooser } from "@/components/VersionChooser";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";

/**
 * Signed-out visitors see the landing page. Signed-in students are asked which version
 * they want: the conversation engine (shown here) or the classic quiz (at /about).
 */
export default function Home() {
  const router = useRouter();
  const { status, user } = useAuth();
  const { ready, profile, version, forgotten, chooseVersion } = useStore();
  const classic = status === "user" && ready && version === "classic";

  useEffect(() => {
    if (classic) router.replace("/about");
  }, [classic, router]);

  if (status === "anon") return <Landing />;
  if (!ready || !user || classic) return <Loading />;
  if (!version) return <VersionChooser name={profile.name} onChoose={chooseVersion} />;
  // A new key gives a new conversation: this page stays in memory while the student is on My Account.
  return <Guide key={`${user.id} ${forgotten ?? 0}`} />;
}
