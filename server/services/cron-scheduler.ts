import cron from 'node-cron';
import { coachingSessionMeetingReminder } from 'server/utils/reminder';
 

let isRunning = false;

const wait = (ms: number) => new Promise((res) => setTimeout(res, ms));

export const scheduledCronJobs = async() => {
  // Run the cron job every 20 seconds
  // cron.schedule('*/20 * * * * *', async () => {
  //   console.log("cron job running...", isRunning);
  //   if (isRunning) return;
  //   isRunning = true;
  //   try {
  //     await coachingSessionMeetingReminder()
  //       console.log("cron job completed", isRunning);
  //   } catch (err) {
  //     console.error(err);
  //   } finally {
  //     isRunning = false;
  //   }
  // });
};
