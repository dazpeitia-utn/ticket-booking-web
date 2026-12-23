import type { ReactNode } from 'react';

import { checkAccess, useSession, type AccessRule } from '@/entities/session';
import { AdminKeyForm } from '@/features/enter-admin-key';
import { SwitchRolePrompt } from '@/features/switch-role';

type AccessGateProps = AccessRule & { children: ReactNode };

export function AccessGate({ children, ...rule }: AccessGateProps) {
  const access = checkAccess(useSession(), rule);
  if (access === 'wrong-role') return <SwitchRolePrompt role={rule.role} />;
  if (access === 'needs-key') return <AdminKeyForm />;
  return children;
}
