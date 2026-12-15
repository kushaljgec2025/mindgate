import { auth, currentUser } from "@clerk/nextjs/server";

export type TeamAccessResult =
  | {
      authorized: true;
      userId: string;
      email: string;
    }
  | {
      authorized: false;
      status: 401 | 403;
      reason: string;
      email?: string;
    };

export function getAllowedTeamEmails(): string[] {
  const raw = process.env.TEAM_ADMIN_EMAILS ?? "";
  return raw
    .split(/[,\n]/)
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Verifies that the current Clerk session belongs to a verified email
 * included in TEAM_ADMIN_EMAILS. Fails closed if the allowlist is empty.
 */
export async function verifyTeamAccess(): Promise<TeamAccessResult> {
  const { userId } = await auth();
  if (!userId) {
    return {
      authorized: false,
      status: 401,
      reason: "Sign in required to access the team overview.",
    };
  }

  const allowedEmails = getAllowedTeamEmails();
  if (allowedEmails.length === 0) {
    return {
      authorized: false,
      status: 403,
      reason:
        "TEAM_ADMIN_EMAILS is not configured on the server. Add up to 4 comma-separated teammate emails in .env.local.",
    };
  }

  const user = await currentUser();
  if (!user) {
    return {
      authorized: false,
      status: 401,
      reason: "Unable to resolve the signed-in Clerk user.",
    };
  }

  const primaryEmail =
    user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId)
      ?.emailAddress ?? user.emailAddresses[0]?.emailAddress;

  const verifiedEmails = user.emailAddresses
    .filter((e) => e.verification?.status === "verified")
    .map((e) => e.emailAddress.toLowerCase());

  const matchedEmail = verifiedEmails.find((email) =>
    allowedEmails.includes(email)
  );

  if (!matchedEmail) {
    return {
      authorized: false,
      status: 403,
      email: primaryEmail,
      reason: primaryEmail
        ? `Access denied for ${primaryEmail}. Only allowlisted team members can view this dashboard.`
        : "Access denied. Only allowlisted team members with a verified email can view this dashboard.",
    };
  }

  return {
    authorized: true,
    userId,
    email: matchedEmail,
  };
}
