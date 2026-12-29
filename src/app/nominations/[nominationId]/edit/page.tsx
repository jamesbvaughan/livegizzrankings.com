import { formatDistanceToNow } from "date-fns";
import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";

import { editNomination } from "@/actions/editNomination";
import { ensureAdmin } from "@/auth/utils";
import NominationForm from "@/components/NominationEditForm";
import { PageContent, PageTitle } from "@/components/ui";
import { getNominationById } from "@/dbUtils";
import { db } from "@/drizzle/db";
import { performances } from "@/drizzle/schema";

interface EditNominationPageProps {
  params: Promise<{ nominationId: string }>;
}

export function generateMetadata(): Metadata {
  return {
    title: "Edit Nomination",
    description:
      "Link a nomination to a performance or mark it as will not add.",
  };
}

export default async function EditNominationPage({
  params,
}: EditNominationPageProps) {
  await ensureAdmin();

  const { nominationId } = await params;
  const nomination = await getNominationById(nominationId);

  const recentPerformances = await db.query.performances.findMany({
    limit: 50,
    orderBy: [
      // Always include the performance that's already linked, however old it
      // is. Otherwise the form couldn't select it, and saving would unlink it.
      ...(nomination.performanceId
        ? [desc(eq(performances.id, nomination.performanceId))]
        : []),
      desc(performances.createdAt),
    ],
    with: {
      song: {
        with: {
          album: true,
        },
      },
      show: true,
    },
  });

  return (
    <>
      <PageTitle>Edit Nomination</PageTitle>

      <PageContent>
        <div className="border-muted-2 mb-6 border p-4">
          <p>
            <span className="font-medium">Nomination:</span>{" "}
            <span className="">{nomination.message}</span>
          </p>
          <p className="text-muted mt-2 text-sm">
            Submitted{" "}
            {formatDistanceToNow(nomination.createdAt, { addSuffix: true })} by{" "}
            {nomination.userId ?? "an anonymous visitor"}
          </p>
        </div>

        <NominationForm
          action={editNomination}
          nomination={nomination}
          performances={recentPerformances}
          submitLabel="Update Nomination"
        />
      </PageContent>
    </>
  );
}
