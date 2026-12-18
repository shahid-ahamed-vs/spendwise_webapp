import { FamilyGroup } from '../models/FamilyGroup.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Resolves the ownership filter and role permissions for the current user's active workspace.
 */
export async function resolveWorkspaceContext(user, { requireWrite = false } = {}) {
  const mode = user.workspaceMode || 'personal';

  if (mode === 'family' && user.activeFamilyId) {
    const group = await FamilyGroup.findById(user.activeFamilyId);
    if (group) {
      const member = group.members.find(
        (m) => m.userId && String(m.userId) === String(user._id) && m.status === 'active'
      );
      if (member) {
        if (requireWrite && member.role === 'viewer') {
          throw new ApiError(403, 'Viewer role cannot modify shared family financial records.');
        }
        return {
          workspaceMode: 'family',
          familyGroup: group,
          memberRole: member.role,
          queryFilter: { familyGroupId: group._id, workspaceMode: 'family' },
          ownerPayload: {
            userId: group.ownerId,
            addedByUserId: user._id,
            addedByName: user.fullName,
            familyGroupId: group._id,
            workspaceMode: 'family',
          },
        };
      }
    }
  }

  return {
    workspaceMode: mode === 'business' ? 'business' : 'personal',
    familyGroup: null,
    memberRole: 'admin',
    queryFilter: {
      userId: user._id,
      workspaceMode: mode === 'business' ? 'business' : 'personal',
    },
    ownerPayload: {
      userId: user._id,
      addedByUserId: user._id,
      addedByName: user.fullName,
      familyGroupId: null,
      workspaceMode: mode === 'business' ? 'business' : 'personal',
    },
  };
}

