import type { LearnerSkillProfileEntry } from "@shared/schema";

/**
 * Calculate composite skill score as the simple mean of all non-null, non-zero ratings.
 * Matches the existing Python Skill Framework's calculate_proficiency() logic.
 */
export function calculateComposite(profile: Partial<LearnerSkillProfileEntry>): number {
  const ratings = [
    profile.selfRating,
    profile.managerRating,
    profile.peerRating,
    profile.clientRating,
    profile.practiceRating,
    profile.assessmentRating,
    profile.courseRating,
  ].filter((r): r is number => r !== null && r !== undefined && r > 0);

  if (ratings.length === 0) return 0;
  return ratings.reduce((sum, r) => sum + r, 0) / ratings.length;
}

/**
 * Map a source product to the corresponding rating column on learner_skill_profile.
 */
export function getRatingColumn(sourceProduct: string): keyof Pick<
  LearnerSkillProfileEntry,
  "selfRating" | "managerRating" | "peerRating" | "clientRating" | "practiceRating" | "assessmentRating" | "courseRating"
> {
  const mapping: Record<string, keyof Pick<
    LearnerSkillProfileEntry,
    "selfRating" | "managerRating" | "peerRating" | "clientRating" | "practiceRating" | "assessmentRating" | "courseRating"
  >> = {
    self: "selfRating",
    manager: "managerRating",
    peer: "peerRating",
    client: "clientRating",
    rehearse: "practiceRating",
    selliq: "practiceRating",
    leap_course: "courseRating",
    leap_360: "assessmentRating",
    leap_micro: "assessmentRating",
  };
  return mapping[sourceProduct] || "selfRating";
}
