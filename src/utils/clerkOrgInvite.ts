import type { AccessRole, Organization, OrganizationMember } from '../types/project';

export function mapAccessRoleToClerkRole(role: AccessRole | string): 'org:admin' | 'org:member' {
  const r = String(role || '').toLowerCase().trim();
  return r === 'admin' || r === 'owner' ? 'org:admin' : 'org:member';
}

export function mapClerkRoleToAccessRole(clerkRole?: string | null): AccessRole {
  const r = String(clerkRole || '').toLowerCase().trim();
  if (r === 'org:admin' || r === 'admin') return 'admin';
  return 'editor';
}

async function resolveClerkOrgResource(
  clerk: any,
  userMembershipsData: any[] | undefined,
  org: Organization,
  getToken: () => Promise<string | null>
): Promise<{ clerkOrg: any; clerkOrgId: string }> {
  let clerkOrgId = org.clerk_org_id || '';

  if (!clerkOrgId) {
    if (typeof clerk?.createOrganization !== 'function') {
      throw new Error('Clerk Organizations SDK is unavailable. Enable Organizations in your Clerk Dashboard.');
    }
    const created = await clerk.createOrganization({ name: org.name });
    clerkOrgId = created.id;

    const token = await getToken();
    if (token) {
      await fetch('/api/organizations', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          action: 'update',
          id: org.id,
          clerkOrgId
        })
      }).catch(() => {});
    }
    return { clerkOrg: created, clerkOrgId };
  }

  const fromMemberships = userMembershipsData?.find(
    (m: any) => m?.organization?.id === clerkOrgId
  )?.organization;
  if (fromMemberships) {
    return { clerkOrg: fromMemberships, clerkOrgId };
  }

  if (typeof clerk?.getOrganization === 'function') {
    const fetched = await clerk.getOrganization(clerkOrgId);
    if (fetched) return { clerkOrg: fetched, clerkOrgId };
  }

  throw new Error('Could not load this organization from Clerk. Make sure you are a member of the Clerk organization.');
}

export async function getClerkPendingInvitations(
  clerk: any,
  userMembershipsData: any[] | undefined,
  clerkOrgId?: string | null
): Promise<any[]> {
  if (!clerkOrgId) return [];
  try {
    const orgRes =
      userMembershipsData?.find((m: any) => m?.organization?.id === clerkOrgId)?.organization ||
      (typeof clerk?.getOrganization === 'function' ? await clerk.getOrganization(clerkOrgId) : null);
    if (!orgRes || typeof orgRes.getInvitations !== 'function') return [];
    const res = await orgRes.getInvitations({ status: ['pending'], pageSize: 50 });
    return Array.isArray(res?.data) ? res.data : [];
  } catch (_) {
    return [];
  }
}

export async function inviteMemberViaClerk(params: {
  clerk: any;
  userMembershipsData: any[] | undefined;
  revalidateMemberships?: () => Promise<any>;
  org: Organization;
  email: string;
  role: AccessRole;
  getToken: () => Promise<string | null>;
}): Promise<{ clerkOrgId: string; invitationId?: string; alreadyMember?: boolean }> {
  const { clerk, userMembershipsData, revalidateMemberships, org, email, role, getToken } = params;
  const normalizedEmail = email.trim().toLowerCase();
  const clerkRole = mapAccessRoleToClerkRole(role);

  const { clerkOrgId } = await resolveClerkOrgResource(
    clerk,
    userMembershipsData,
    org,
    getToken
  );

  // Use backend Clerk API (`POST /organizations/:id/invitations`) so invitations have
  // `redirect_url: https://app.gtmobserver.com/sign-up` and zero frontend session reverification issues.
  const token = await getToken();
  if (!token) {
    throw new Error('Authentication session expired. Please refresh and sign in again.');
  }

  const res = await fetch('/api/organizations', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      action: 'add_member',
      id: org.id,
      email: normalizedEmail,
      role,
      skipCustomEmail: false
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to send organization invitation.');
  }
  if (data.clerkError) {
    throw new Error(data.clerkError);
  }

  if (revalidateMemberships) {
    await revalidateMemberships().catch(() => {});
  }

  return { clerkOrgId, alreadyMember: false };
}

export async function updateMemberViaClerk(params: {
  clerk: any;
  userMembershipsData: any[] | undefined;
  org: Organization;
  member: OrganizationMember;
  nextRole: AccessRole;
  getToken: () => Promise<string | null>;
}): Promise<void> {
  const { clerk, userMembershipsData, org, member, nextRole, getToken } = params;
  const clerkRole = mapAccessRoleToClerkRole(nextRole);

  if (org.clerk_org_id && member.user_id) {
    try {
      const { clerkOrg } = await resolveClerkOrgResource(clerk, userMembershipsData, org, getToken);
      if (typeof clerkOrg.updateMember === 'function') {
        await clerkOrg.updateMember({ userId: member.user_id, role: clerkRole });
      }
    } catch (_) {}
  }

  const token = await getToken();
  if (!token) throw new Error('Authentication session expired.');
  const res = await fetch('/api/organizations', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      action: 'update_member',
      id: org.id,
      memberId: member.id,
      role: nextRole
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to update role');
}

export async function removeMemberViaClerk(params: {
  clerk: any;
  userMembershipsData: any[] | undefined;
  org: Organization;
  member: OrganizationMember;
  getToken: () => Promise<string | null>;
}): Promise<void> {
  const { clerk, userMembershipsData, org, member, getToken } = params;

  if (org.clerk_org_id) {
    try {
      const { clerkOrg } = await resolveClerkOrgResource(clerk, userMembershipsData, org, getToken);
      const pending = await clerkOrg.getInvitations?.({ status: ['pending'], pageSize: 50 });
      const matchingInvite = (pending?.data || []).find(
        (inv: any) =>
          String(inv?.emailAddress || '').toLowerCase().trim() ===
          String(member.email || '').toLowerCase().trim()
      );
      if (matchingInvite && typeof matchingInvite.revoke === 'function') {
        await matchingInvite.revoke();
      }
      if (member.user_id && typeof clerkOrg.removeMember === 'function') {
        await clerkOrg.removeMember(member.user_id);
      }
    } catch (_) {}
  }

  const token = await getToken();
  if (!token) throw new Error('Authentication session expired.');
  const res = await fetch('/api/organizations', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      action: 'remove_member',
      id: org.id,
      memberId: member.id
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to remove member');
}
