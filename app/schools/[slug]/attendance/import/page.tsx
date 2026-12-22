import Link from "next/link";
import { notFound } from "next/navigation";
import { getAttendancePreview, readAttendanceImports, rowIssue } from "../../../../../lib/attendance";
import { attendanceLabels } from "../../../../../lib/attendance-csv";
import { requireOrganization } from "../../../../../lib/organizations";
import { commitAttendanceUpload, previewAttendanceUpload } from "./actions";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const previewLimit = 100;

export default async function AttendanceImportPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ batch?: string | string[]; problem?: string }>;
}) {
  const { slug } = await params;
  const access = await requireOrganization(slug, "hr_admin");
  const { batch: batchId, problem } = await searchParams;
  const attendancePath = `/schools/${encodeURIComponent(slug)}/attendance`;
  if (batchId && (typeof batchId !== "string" || !uuid.test(batchId))) notFound();
  const [batch, history] = await Promise.all([
    batchId ? getAttendancePreview(access, batchId) : undefined,
    readAttendanceImports(access.id),
  ]);
  if (batchId && !batch) notFound();

  const additions = batch?.classified.filter((row) => row.outcome === "new").length ?? 0;
  const duplicates = batch?.classified.filter((row) => row.outcome === "existing").length ?? 0;
  const issues = batch ? [
    ...batch.issues,
    ...batch.classified.flatMap((row) => {
      const message = rowIssue(row);
      return message ? [{ line: row.line, message }] : [];
    }),
  ].sort((a, b) => (a.line ?? 0) - (b.line ?? 0)) : [];
  const formatter = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium", timeStyle: "short", timeZone: access.timeZone,
  });

  return (
    <main className="workspace attendance">
      <header className="attendance-heading">
        <Link href={attendancePath}>{access.name} / Attendance</Link>
        <h1>Import attendance</h1>
        <p>Upload a CSV, check the rows, then confirm to add them to staff calendars.</p>
      </header>

      {batch?.confirmed && (
        <div className="message import-result" role="status">
          <strong>Attendance imported</strong>
          <span>{batch.inserted} rows added, {batch.skipped} already recorded.</span>
          <Link href={attendancePath}>View staff calendars</Link>
        </div>
      )}

      {batch && !batch.confirmed && (
        <section className="panel import-review" aria-labelledby="preview-heading">
          <div className="attendance-toolbar">
            <div><h2 id="preview-heading">Review import</h2><p className="file-name">{batch.fileName}</p></div>
            <Link href={attendancePath + "/import"}>Choose another file</Link>
          </div>
          <dl className="attendance-counts">
            <div><dt>Ready to add</dt><dd>{additions}</dd></div>
            <div><dt>Already recorded</dt><dd>{duplicates}</dd></div>
            <div><dt>Issues to fix</dt><dd>{issues.length}</dd></div>
          </dl>

          {issues.length > 0 && (
            <div className="import-issues" aria-labelledby="issues-heading">
              <h3 id="issues-heading">Fix these issues, then upload the file again</h3>
              <ul>{issues.map((issue, index) => (
                <li key={index}>{issue.line ? <strong>Row {issue.line}. </strong> : null}{issue.message}</li>
              ))}</ul>
            </div>
          )}

          {batch.classified.length > 0 && (
            <>
              <div className="table-scroll" tabIndex={0} role="region" aria-label="Attendance rows">
                <table className="attendance-table">
                  <thead><tr><th scope="col">Row</th><th scope="col">Employee</th><th scope="col">Date</th><th scope="col">Status</th><th scope="col">In</th><th scope="col">Out</th><th scope="col">Import result</th></tr></thead>
                  <tbody>{batch.classified.slice(0, previewLimit).map((row) => (
                    <tr key={row.line}>
                      <td>{row.line}</td><td>{row.employeeId}</td><td>{row.workDate}</td>
                      <td>{attendanceLabels[row.status]}</td><td>{row.checkIn ?? "—"}</td><td>{row.checkOut ?? "—"}</td>
                      <td>{row.outcome === "existing" ? "Already recorded" : row.outcome === "new" ? "Ready to add" : "Needs attention"}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              {batch.classified.length > previewLimit && <p>Showing the first {previewLimit} rows. The totals cover the entire file.</p>}
            </>
          )}

          {issues.length === 0 && batch.classified.length > 0 && (
            <form className="confirm-import" action={commitAttendanceUpload.bind(null, slug, batch.id)}>
              <button>Confirm import</button>
              <span>{additions} new rows will be added. {duplicates} existing rows will be skipped.</span>
            </form>
          )}
        </section>
      )}

      {(!batch || batch.confirmed) && (
        <section className="panel upload-panel" aria-labelledby="upload-heading">
          <div className="attendance-toolbar">
            <div><h2 id="upload-heading">Choose a file</h2><p>Use a UTF-8 CSV with up to 2,500 rows and a maximum size of 512 KB.</p></div>
            <a href={attendancePath + "/import/sample"} download>Download sample CSV</a>
          </div>
          {problem && <p className="message" role="alert">{problem === "size" ? "Choose a CSV smaller than 512 KB." : "Choose a CSV containing attendance records."}</p>}
          <form className="upload-form" action={previewAttendanceUpload.bind(null, slug)}>
            <label>Attendance CSV<input type="file" name="attendance" accept=".csv,text/csv" required /></label>
            <button>Preview import</button>
          </form>
        </section>
      )}

      {history.length > 0 && (
        <section className="panel" aria-labelledby="history-heading">
          <h2 id="history-heading">Recent imports</h2>
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Recent attendance imports">
            <table className="attendance-table">
              <thead><tr><th scope="col">File</th><th scope="col">Confirmed</th><th scope="col">Imported by</th><th scope="col">Added</th><th scope="col">Skipped</th></tr></thead>
              <tbody>{history.map((item, index) => (
                <tr key={index}>
                  <td>{item.fileName}</td><td>{formatter.format(item.confirmedAt)}</td><td>{item.uploadedBy}</td>
                  <td>{item.inserted}</td><td>{item.skipped}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
