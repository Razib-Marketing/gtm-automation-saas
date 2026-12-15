'use client';

import React from 'react';
import { AccessDashboard } from './AccessDashboard';
import type { Organization } from '../types/project';

interface OrganizationAccessPageProps {
  organization: Organization;
}

export const OrganizationAccessPage: React.FC<OrganizationAccessPageProps> = ({ organization }) => {
  return <AccessDashboard scopedOrg={organization} />;
};
