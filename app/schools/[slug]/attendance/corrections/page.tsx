import Link from "next/link";
import { readManagerInbox } from "../../../../../lib/attendance-corrections";
import type { Correction } from "../../../../../lib/attendance-corrections";
import { requireOrganization } from "../../../../../lib/organizations";
import { correctionDay, correctionLabels, RequestDetails } from "./request-details";
import { ReviewForm } from "./forms";

function CorrectionCard({ item, slug, timeZone }: { item: Correction; slug: string; timeZone: string }) {
  return (
    <article id={`request-${item.id}`} className="panel correction-card">
      <header className="attendance-toolbar">
        <div><h3>{item.employeeName}</h3><p>{correctionDay.format(new Date(item.workDate + "T00:00:00Z"))}</p></div>
        <span className={`correction-state ${item.state}`}>{correctionLabels[item.state]}</span>
      </header>
      <RequestDetails item={item} timeZone={timeZone} />
      {item.state === "pending" && <ReviewForm slug={slug} id={item.id} />}
    </article>
  );
}

export default async function CorrectionInbox({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const { slug } = await params;
  const access = await requireOrganization(slug, "manager");
  const { result } = await searchParams;
  const requests = await readManagerInbox(access);
  const pending = requests.filter((item) => item.state === "pending");
  const reviewed = requests.filter((item) => item.state !== "pending");
  return (
    <main className="workspace attendance">
      <header className="attendance-heading">
        <Link href={`/schools/${encodeURIComponent(slug)}`}>{access.name}</Link>
        <h1>Correction requests</h1>
        <p>Review attendance changes requested by the staff assigned to you.</p>
      </header>
      {result && <p className="message" role="status">{result === "reviewed" ? "Decision recorded." : "This request already has a decision."}</p>}
      <section aria-labelledby="pending-heading" className="correction-section">
        <h2 id="pending-heading">Awaiting your review</h2>
        {pending.length ? pending.map((item) => <CorrectionCard key={item.id} item={item} slug={slug} timeZone={access.timeZone} />)
          : <p className="correction-empty">There are no requests awaiting your review.</p>}
      </section>
      {reviewed.length > 0 && (
        <section aria-labelledby="reviewed-heading" className="correction-section">
          <h2 id="reviewed-heading">Decision history</h2>
          {reviewed.map((item) => <CorrectionCard key={item.id} item={item} slug={slug} timeZone={access.timeZone} />)}
        </section>
      )}
    </main>
  );
}
