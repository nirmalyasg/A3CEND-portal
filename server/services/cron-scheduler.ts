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
  //     let res = await sendPostSessionFeedbackEmail();
  //     console.log("feedback email sent", isRunning, res);
  //     res = await sendNoRecentSessionReminderEmails()
  //     console.log("session reminder email sent", isRunning, res);
  //   } catch (err) {
  //     console.error(err);
  //   } finally {
  //     isRunning = false;
  //   }
  // });
};
