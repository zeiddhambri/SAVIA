export type SelfProfileMutationInput = Record<string, unknown>;

/**
 * Self-service profile edits must never grant roles or attest parental consent.
 * Role assignment and consent verification belong to separate trusted workflows.
 */
export function getSelfProfileMutationError(
  currentRole: string,
  input: SelfProfileMutationInput,
): string | null {
  if (input.role !== undefined && input.role !== currentRole) {
    return 'Le changement de rôle nécessite une validation administrative.';
  }
  if (Object.prototype.hasOwnProperty.call(input, 'parentalConsentVerified')) {
    return 'Le statut de consentement parental ne peut pas être modifié depuis le profil.';
  }
  return null;
}


export function isAiTutorAccessAllowed(input: {
  role: string;
  familyLinked: boolean;
  tutorAllowed: boolean;
  aiTutorConsent: boolean;
  dataProcessingConsent: boolean;
}): boolean {
  return input.role === 'student'
    && input.familyLinked
    && input.tutorAllowed
    && input.aiTutorConsent
    && input.dataProcessingConsent;
}
