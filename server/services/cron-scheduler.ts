import cron from "node-cron";
import {
  coachingSessionMeetingReminder,
  sendPostSessionFeedbackEmail,sendNoRecentSessionReminderEmails
} from "server/utils/scheduled-task";

let isRunning = false;

const wait = (ms: number) => new Promise((res) => setTimeout(res, ms));

export const scheduledCronJobs = async () => {
  // Run the cron job every 30 min
  // cron.schedule("*/30 * * * *", async () => {
  //   console.log("cron job running...", isRunning);
  //   if (isRunning) return;
  //   isRunning = true;
  //   try {
  //     const res = await sendPostSessionFeedbackEmail();
  //     const res = await sendNoRecentSessionReminderEmails()
  //     console.log("cron job completed", isRunning, res);
  //   } catch (err) {
  //     console.error(err);
  //   } finally {
  //     isRunning = false;
  //   }
  // });
};
