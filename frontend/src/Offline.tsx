import Survey from "./Survey";
import type { Language } from "./preferences";

export default function Offline({ lang }: { lang: Language }) {
  const sw = lang === "sw";
  return (
    <section className="entry">
      <Survey lang={lang} />
      <div className="credentials">
        <p className="eyebrow">
          {sw ? "Hali ya muunganisho" : "Connection status"}
        </p>
        <h2 role="status">{sw ? "Huna muunganisho" : "You’re offline"}</h2>
        <p className="mt-4">
          {sw
            ? "Unganisha tena ili kuthibitisha akaunti na kufungua rejista."
            : "Reconnect to verify your account and open the register."}
        </p>
        <p className="mt-4">
          {sw
            ? "Rekodi na rasimu hazijahifadhiwa kwenye kifaa hiki."
            : "Records and unsaved drafts are unavailable offline."}
        </p>
        <p className="mt-4">
          {sw
            ? "Ikiwa unatumia kifaa cha pamoja, unganisha tena na uondoke kabla ya kukikabidhi."
            : "On a shared device, reconnect and sign out before handing it over."}
        </p>
      </div>
    </section>
  );
}
