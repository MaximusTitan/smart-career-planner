"use client";

import { Guide } from "@/components/guide/Guide";
import { Landing } from "@/components/Landing";
import { Loading } from "@/components/Loading";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";

/** Signed-out visitors see the landing page; signed-in students get the conversation engine. */
export default function Home() {
  const { status, user } = useAuth();
  const { ready } = useStore();

  if (status === "anon") return <Landing />;
  if (!ready || !user) return <Loading />;
  return <Guide key={user.id} />;
}
