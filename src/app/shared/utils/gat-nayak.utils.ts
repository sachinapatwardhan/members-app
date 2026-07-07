import { GatNayakCreateInput, GatNayakUpdateInput } from '../../models/gat-nayak.model';

const normalizeText = (value: string): string => value.trim().replace(/\s+/g, ' ');

export function normalizeGatNayakCreateInput(
  gatNayak: GatNayakCreateInput
): GatNayakCreateInput {
  return {
    name: normalizeText(gatNayak.name),
    contactNo: normalizeText(gatNayak.contactNo),
    basti: normalizeText(gatNayak.basti),
    description: normalizeText(gatNayak.description ?? '')
  };
}

export function normalizeGatNayakUpdateInput(
  gatNayak: GatNayakUpdateInput
): GatNayakUpdateInput {
  const normalized: GatNayakUpdateInput = {};

  if (typeof gatNayak.name === 'string') {
    normalized.name = normalizeText(gatNayak.name);
  }

  if (typeof gatNayak.contactNo === 'string') {
    normalized.contactNo = normalizeText(gatNayak.contactNo);
  }

  if (typeof gatNayak.basti === 'string') {
    normalized.basti = normalizeText(gatNayak.basti);
  }

  if (typeof gatNayak.description === 'string') {
    normalized.description = normalizeText(gatNayak.description);
  }

  return normalized;
}
