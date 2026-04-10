import { db } from "../db";
import { skillEvents, learnerSkillProfile } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import { calculateComposite, getRatingColumn } from "./composite-score";

interface SkillEventInput {
  userId: number;
  skillId: number;
  companyId?: number;
  sourceProduct: string;
  sourceId?: string;
  score: number;
  evidence?: unknown;
}

/**
 * Process a skill event: log it, upsert profile, recalculate composite.
 * This is the single entry point for all skill score changes.
 */
export async function processSkillEvent(
  event: SkillEventInput,
): Promise<{ eventId: number; compositeScore: number }> {
  // 1. Insert into skill_events
  const [inserted] = await db
    .insert(skillEvents)
    .values({
      userId: event.userId,
      skillId: event.skillId,
      companyId: event.companyId ?? null,
      sourceProduct: event.sourceProduct,
      sourceId: event.sourceId ?? null,
      score: event.score,
      evidence: event.evidence ?? null,
    })
    .returning();

  // 2. Find or create learner_skill_profile
  let [profile] = await db
    .select()
    .from(learnerSkillProfile)
    .where(
      and(
        eq(learnerSkillProfile.userId, event.userId),
        eq(learnerSkillProfile.skillId, event.skillId),
      ),
    );

  if (!profile) {
    [profile] = await db
      .insert(learnerSkillProfile)
      .values({
        userId: event.userId,
        skillId: event.skillId,
        companyId: event.companyId ?? null,
        totalDataPoints: 0,
      })
      .returning();
  }

  // 3. Determine which rating column to update
  const ratingColumn = getRatingColumn(event.sourceProduct);
  const currentValue = profile[ratingColumn];

  let newValue: number;
  if (
    ratingColumn === "practiceRating" &&
    currentValue !== null &&
    currentValue !== undefined
  ) {
    // EMA for practice ratings (REHEARSE/SELLIQ) — recent sessions matter more
    newValue = 0.3 * event.score + 0.7 * currentValue;
  } else {
    // Direct overwrite for all other sources
    newValue = event.score;
  }

  // 4. Update profile and recompute composite
  const updateData: Record<string, unknown> = {
    [ratingColumn]: newValue,
    totalDataPoints: (profile.totalDataPoints ?? 0) + 1,
    lastUpdatedBy: event.sourceProduct,
    updatedAt: new Date(),
  };

  // Build updated profile to compute composite
  const updatedProfile = { ...profile, ...updateData };
  updateData.compositeScore = calculateComposite(updatedProfile);

  await db
    .update(learnerSkillProfile)
    .set(updateData)
    .where(eq(learnerSkillProfile.id, profile.id));

  return {
    eventId: inserted.id,
    compositeScore: updateData.compositeScore as number,
  };
}
