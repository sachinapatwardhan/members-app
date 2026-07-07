import { MemberCreateInput, MemberUpdateInput } from '../../models/member.model';

const normalizeText = (value: string): string => value.trim().replace(/\s+/g, ' ');

export function normalizeMemberCreateInput(
  member: MemberCreateInput
): MemberCreateInput {
  return {
    fullName: normalizeText(member.fullName),
    contactNo: normalizeText(member.contactNo),
    basti: normalizeText(member.basti),
    occupation: normalizeText(member.occupation),
    description: normalizeText(member.description ?? ''),
    havingUniform: member.havingUniform,
    gatNayakName: normalizeText(member.gatNayakName)
  };
}

export function normalizeMemberUpdateInput(
  member: MemberUpdateInput
): MemberUpdateInput {
  const normalized: MemberUpdateInput = {};

  if (typeof member.fullName === 'string') {
    normalized.fullName = normalizeText(member.fullName);
  }

  if (typeof member.contactNo === 'string') {
    normalized.contactNo = normalizeText(member.contactNo);
  }

  if (typeof member.basti === 'string') {
    normalized.basti = normalizeText(member.basti);
  }

  if (typeof member.occupation === 'string') {
    normalized.occupation = normalizeText(member.occupation);
  }

  if (typeof member.description === 'string') {
    normalized.description = normalizeText(member.description);
  }

  if (typeof member.havingUniform === 'boolean') {
    normalized.havingUniform = member.havingUniform;
  }

  if (typeof member.gatNayakName === 'string') {
    normalized.gatNayakName = normalizeText(member.gatNayakName);
  }

  return normalized;
}
