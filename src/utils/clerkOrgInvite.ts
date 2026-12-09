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

  const { clerkOrg, clerkOrgId } = await resolveClerkOrgResource(
    clerk,
    userMembershipsData,
    org,
    getToken
  );

  let invitationId: string | undefined;
  let alreadyMember = false;

  // Revoke any stale pending invitation for this email so Clerk sends a fresh __clerk_ticket link
  if (typeof clerkOrg.getInvitations === 'function') {
    try {
      const pending = await clerkOrg.getInvitations({ status: ['pending'], pageSize: 50 });
      const existingInvite = (pending?.data || []).find(
        (inv: any) => String(inv?.emailAddress || '').toLowerCase().trim() === normalizedEmail
      );
      if (existingInvite && typeof existingInvite.revoke === 'function') {
        await existingInvite.revoke();
      }
    } catch (_) {}
  }

  try {
    const invitation = await clerkOrg.inviteMember({
      emailAddress: normalizedEmail,
      role: clerkRole
    });
    invitationId = invitation?.id;
  } catch (err: any) {
    const msg =
      err?.errors?.[0]?.longMessage ||
      err?.errors?.[0]?.message ||
      err?.message ||
      '';
    if (msg.toLowerCase().includes('already a member') || msg.toLowerCase().includes('already belongs')) {
      alreadyMember = true;
      try {
        const mems = await clerkOrg.getMemberships({ pageSize: 100 });
        const target = (mems?.data || []).find(
          (m: any) =>
            String(m?.publicUserData?.identifier || '').toLowerCase().trim() === normalizedEmail
        );
        if (target?.publicUserData?.userId && typeof clerkOrg.updateMember === 'function') {
          await clerkOrg.updateMember({
            userId: target.publicUserData.userId,
            role: clerkRole
          });
        }
      } catch (_) {}
    } else {
      throw new Error(msg || 'Clerk failed to send organization invitation.');
    }
  }

  // Mirror role in D1 without sending a duplicate non-Clerk email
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
      skipCustomEmail: true
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to sync organization member role.');
  }

  if (revalidateMemberships) {
    await revalidateMemberships().catch(() => {});
  }

  return { clerkOrgId, invitationId, alreadyMember };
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
