import { notFound, redirect } from "next/navigation";
import { readStaff, requireOrganization } from "../../../../../lib/organizations";

export default async function StaffPage({ params }: { params: Promise<{ slug: string; employeeId: string }> }) {
  const { slug, employeeId } = await params;
  const access = await requireOrganization(slug);
  const [person] = await readStaff(access, employeeId);
  if (!person) notFound();
  redirect(`/schools/${encodeURIComponent(slug)}/people/${person.userId}`);
}
