import { Ollie } from "@/components/Ollie";
import { ButtonLink } from "@/components/ui";

/** A friendly page for links that lead nowhere. */
export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 py-8 text-center">
      <Ollie size={180} />
      <h1 className="text-4xl font-black text-violet-950">Hoo! This page flew away 🍃</h1>
      <p className="text-xl font-bold text-slate-700">We couldn&apos;t find it. Let&apos;s fly back home.</p>
      <ButtonLink href="/">Take me home 🏠</ButtonLink>
    </div>
  );
}
