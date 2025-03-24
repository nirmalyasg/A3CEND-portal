import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, addDays, parse, isAfter, startOfDay, set, isValid } from 'date-fns';
import { CalendarClock, Clock, UserRound, Calendar, Loader2, Users, CheckCircle2, AlertCircle, CheckCircle, Info as InfoIcon } from 'lucide-react';
import { Link } from 'wouter';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from '@/hooks/use-toast';
import { ToastAction } from '@/components/ui/toast';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/hooks/use-auth';
import DashboardLayout from '@/components/layout/dashboard-layout';

interface CoachingSession {
  id: number;
  coachId: number;
  userId: number;
  scheduledAt: string;
  duration: number;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
  topic?: string;
  meetingType: 'teams' | 'zoom' | 'meet' | 'in-person';
  meetingUrl?: string;
  meetingId?: string;
  meetingPassword?: string;
  calendarEventId?: string;
  calendarInviteSent?: boolean;
  createdAt: string;
  updatedAt: string;
  coach: {
    id: number;
    userId: number;
    specialization: string;
    availability: any;
    rating: number;
    isActive: boolean;
    user: {
      id: number;
      username: string;
      email: string;
      displayName: string;
    }
  };
  user: {
    id: number;
    username: string;
    email: string;
    displayName: string;
  };
}

function getStatusColor(status: string) {
  switch (status) {
    case 'scheduled':
      return 'bg-blue-100 text-blue-800';
    case 'completed':
      return 'bg-green-100 text-green-800';
    case 'cancelled':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

import { TeamsConfigHelp } from "@/components/calendar/teams-config-help";

// Inline help component specifically for calendar invite context
function TeamsSetupAlert() {
  return (
    <Alert className="mb-4 bg-blue-50 border-blue-200">
      <AlertTitle className="text-blue-800 flex items-center">
        <InfoIcon className="h-4 w-4 mr-2 text-blue-500" />
        Microsoft Teams Integration Required
      </AlertTitle>
      <AlertDescription className="text-blue-700">
        <p className="mb-2">To enable Teams meeting creation and calendar invites, your administrator needs to configure:</p>
        <ul className="list-disc pl-5 text-sm">
          <li>Microsoft Azure application credentials</li>
          <li>API permissions for Teams meetings</li>
          <li>SMTP settings for email invites</li>
        </ul>
        <div className="mt-3 flex justify-end">
          <Button variant="outline" size="sm" asChild>
            <a href="/teams-config" target="_blank" rel="noopener noreferrer" className="text-xs">
              View Configuration Guide
            </a>
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}

function CalendarInviteButton({ sessionId }: { sessionId: number }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const { user } = useAuth();
  
  const handleGenerateInvite = async () => {
    setIsGenerating(true);
    try {
      const response = await fetch(`/api/calendar/coaching-session/${sessionId}/calendar-invite`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        }
      });
      
      const result = await response.json();
      
      if (result.success) {
        toast({
          title: "Calendar invite sent",
          description: "Teams meeting has been created and calendar invites have been sent",
          duration: 5000,
        });
        // Refresh the sessions data
        queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
        // Hide the help if it was showing
        setShowHelp(false);
      } else {
        throw new Error(result.error || "Failed to create calendar invite");
      }
    } catch (error) {
      console.error("Calendar invite error:", error);
      toast({
        title: "Failed to send calendar invite",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive",
        duration: 8000,
      });
      
      // Check if it's a Microsoft Teams configuration error
      if (error instanceof Error && error.message.includes("Microsoft Teams")) {
        toast({
          title: "Microsoft Teams Configuration Required",
          description: "Microsoft Teams integration requires proper API credentials. Please contact your administrator.",
          variant: "destructive",
          duration: 10000,
          action: user?.isAdmin ? (
            <ToastAction 
              altText="Configure Teams" 
              onClick={() => window.open("/teams-config", "_blank")}
            >
              Configure Teams
            </ToastAction>
          ) : undefined,
        });
        
        // Show the inline help component for administrators
        setShowHelp(true);
      }
    } finally {
      setIsGenerating(false);
    }
  };
  
  return (
    <div className="flex flex-col">
      {showHelp && user?.isAdmin && <TeamsSetupAlert />}
      <div className="flex items-center">
        <Button onClick={handleGenerateInvite} disabled={isGenerating}>
          {isGenerating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Calendar className="mr-2 h-4 w-4" />
              Send Teams Invite
            </>
          )}
        </Button>
        {user?.isAdmin && <TeamsConfigHelp />}
      </div>
    </div>
  );
}

function SessionCard({ session, onEditSession }: { session: CoachingSession, onEditSession?: (session: CoachingSession) => void }) {
  const formattedDate = format(new Date(session.scheduledAt), 'PPP');
  const formattedTime = format(new Date(session.scheduledAt), 'p');
  const now = new Date();
  const sessionDate = new Date(session.scheduledAt);
  const isInFuture = sessionDate > now;
  const isWithin15Min = isInFuture && ((sessionDate.getTime() - now.getTime()) < 15 * 60 * 1000);
  const hasTeamsMeeting = Boolean(session.meetingUrl && session.meetingType === 'teams');
  
  return (
    <Card className="mb-4">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl">{session.topic || 'Coaching Session'}</CardTitle>
            <CardDescription>
              <span className="flex items-center">
                <UserRound className="h-4 w-4 mr-2" />
                With {session.coach.user.displayName}
              </span>
            </CardDescription>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge className={getStatusColor(session.status)}>
              {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
            </Badge>
            {hasTeamsMeeting && (
              <Badge variant="outline" className="flex items-center bg-blue-50 text-blue-700 border-blue-200">
                <svg className="w-3 h-3 mr-1" viewBox="0 0 2228 2500" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M2191.7 670.45C2148.31 468.015 2074.22 372.788 2005.02 257.95L2004.73 257.398C1766.44 -127.645 1208.2 -109.144 985.365 286.301C983.43 289.103 981.495 291.904 979.56 294.972C979.56 294.972 978.46 296.628 977.924 297.446C848.727 498.755 681.742 777.787 493.412 1127.76C364.49 1373.32 222.905 1659.41 83.9225 1989.87C43.1385 2087.43 -71.6095 2321.55 65.1555 2432.08C406.207 2745.34 936.351 2231.24 1459.54 1695.68C1994.66 1145.45 2151.18 1035.18 2207.2 887.45C2270.93 733.357 2207.2 729.89 2191.7 670.45Z" fill="#5059C9"/>
                  <path d="M493.68 1127.76C681.7 778.328 848.7 499.297 977.89 297.741C978.44 296.908 979.53 295.237 979.53 295.237C981.465 292.169 983.399 289.367 985.334 286.566C1208.17 -108.878 1766.44 -127.636 2004.73 257.407L2005.02 257.958C2074.22 372.797 2148.33 468.279 2191.72 670.459H493.68V1127.76Z" fill="#7B83EB"/>
                  <path d="M493.68 670.459V1127.76C364.758 1373.32 223.174 1659.41 84.191 1989.87C43.407 2087.43 -71.341 2321.55 65.4239 2432.08C406.475 2745.34 936.619 2231.24 1459.81 1695.68C1994.93 1145.45 2151.45 1035.18 2207.47 887.45C2271.2 733.357 2207.47 729.889 2191.97 670.459H493.68Z" fill="#7B83EB"/>
                  <path d="M889.957 670.459H493.68V1127.76C493.68 1127.76 494.969 1125.76 497.726 1121.47C571.467 1037.38 799.109 780.823 1134.22 670.459H889.957Z" fill="#4B53BC"/>
                  <path d="M2191.97 670.459H1134.22C1469.33 780.823 1696.97 1037.38 1770.71 1121.47C1773.47 1125.76 1774.76 1127.76 1774.76 1127.76C1774.76 1127.76 1926.92 1072.56 1990.65 1034.08C2059.86 996.166 2105.17 959.361 2149.1 923.081C2159.51 913.736 2169.65 903.865 2182.35 887.185C2182.64 886.895 2182.93 886.618 2183.23 886.328C2188.95 880.148 2193.9 873.952 2196.95 869.102C2196.68 863.745 2195.83 856.427 2193.9 846.292C2192.71 838.701 2191.54 831.936 2190.36 825.992C2192.83 811.376 2193.9 799.083 2193.9 795.071C2193.9 780.765 2192.99 766.44 2191.97 752.14C2190.95 724.87 2190.68 701.265 2191.97 670.459Z" fill="#4B53BC"/>
                  <path d="M1774.74 1127.76C1774.74 1127.76 1773.45 1125.76 1770.69 1121.47C1696.95 1037.38 1469.31 780.809 1134.2 670.445H889.934C799.086 670.445 571.444 1037.38 497.702 1121.47C494.945 1125.76 493.656 1127.76 493.656 1127.76C493.656 1127.76 494.945 1125.76 497.702 1121.47C571.444 1037.38 799.086 780.823 1134.2 670.459H889.934" fill="#5059C9"/>
                  <path d="M889.934 670.445H1134.2C1469.31 780.809 1696.95 1037.37 1770.69 1121.46C1773.45 1125.75 1774.74 1127.75 1774.74 1127.75C1774.74 1127.75 1773.45 1125.75 1770.69 1121.46C1696.95 1037.37 1469.31 780.809 1134.2 670.445H889.934Z" fill="#7B83EB"/>
                  <path d="M1361.85 670.445H1134.2C1469.31 780.809 1696.95 1037.37 1770.69 1121.46C1773.45 1125.75 1774.74 1127.75 1774.74 1127.75C1774.74 1127.75 1926.9 1072.55 1990.63 1034.07C1990.63 1034.07 1693.11 789.009 1361.85 670.445Z" fill="#5059C9"/>
                  <path d="M889.93 670.445C799.082 670.445 571.439 1037.37 497.698 1121.46C494.941 1125.75 493.652 1127.75 493.652 1127.75C493.652 1127.75 494.941 1125.75 497.698 1121.46C571.439 1037.37 799.082 780.809 1134.19 670.445H889.93Z" fill="#5059C9"/>
                  <path d="M662.298 670.445H889.952C799.104 670.445 571.462 1037.37 497.72 1121.46C494.963 1125.75 493.674 1127.75 493.674 1127.75C493.674 1127.75 342.587 1072.55 277.767 1034.07C277.767 1034.07 575.28 789.009 662.298 670.445Z" fill="#7B83EB"/>
                  <path d="M1361.85 670.445H1134.2C1469.31 780.809 1696.95 1037.37 1770.69 1121.46C1773.45 1125.75 1774.74 1127.75 1774.74 1127.75C1774.74 1127.75 1926.9 1072.55 1990.63 1034.07C1990.63 1034.07 1693.11 789.009 1361.85 670.445Z" fill="#7B83EB"/>
                  <path d="M889.957 670.445H662.306C575.287 789.009 277.775 1034.07 277.775 1034.07C342.594 1072.55 493.682 1127.75 493.682 1127.75C493.682 1127.75 494.971 1125.75 497.728 1121.46C571.469 1037.37 799.111 670.445 889.957 670.445Z" fill="#4B53BC"/>
                  <path d="M889.957 670.445C799.109 670.445 571.467 1037.37 497.726 1121.46C494.969 1125.75 493.68 1127.75 493.68 1127.75C493.68 1127.75 494.969 1125.75 497.726 1121.46C571.467 1037.37 799.109 780.809 1134.22 670.445H889.957Z" fill="#4B53BC"/>
                  <path d="M1134.22 670.445C1469.33 780.809 1696.97 1037.37 1770.71 1121.46C1773.47 1125.75 1774.76 1127.75 1774.76 1127.75C1774.76 1127.75 1773.47 1125.75 1770.71 1121.46C1696.97 1037.37 1469.33 780.809 1134.22 670.445Z" fill="#4B53BC"/>
                  <path d="M556.227 1497.7H394.523V1181.17H556.227C590.594 1181.17 620.07 1187.65 644.652 1200.62C669.234 1213.57 687.956 1232.36 700.819 1256.96C713.696 1281.55 720.127 1310.95 720.127 1345.15C720.127 1379.36 713.696 1407.02 700.819 1430.96C687.956 1454.9 669.234 1474.24 644.652 1488.56C620.07 1494.66 590.594 1497.7 556.227 1497.7ZM457.662 1442.01H552.324C577.718 1442.01 598.769 1438.58 615.477 1431.74C632.171 1424.89 644.652 1413.86 653.092 1398.65C661.518 1383.44 665.731 1366.32 665.731 1345.27C665.731 1324.23 661.518 1305.47 653.092 1289.16C644.652 1272.84 632.171 1260.12 615.477 1251.13C598.769 1242.14 577.718 1237.64 552.324 1237.64H457.662V1442.01Z" fill="white"/>
                  <path d="M1002.67 1500.95C974.281 1500.95 948.887 1494.87 926.509 1482.71C904.132 1470.54 886.505 1453.58 873.627 1431.85C860.75 1410.11 854.319 1384.83 854.319 1356.01C854.319 1327.19 860.75 1301.91 873.627 1280.17C886.505 1258.44 904.132 1241.48 926.509 1229.31C948.887 1217.15 974.281 1211.07 1002.67 1211.07C1031.06 1211.07 1056.45 1217.15 1078.83 1229.31C1101.2 1241.48 1118.84 1258.44 1131.71 1280.17C1144.59 1301.91 1151.03 1327.19 1151.03 1356.01C1151.03 1384.83 1144.59 1410.11 1131.71 1431.85C1118.84 1453.58 1101.2 1470.54 1078.83 1482.71C1056.45 1494.87 1031.06 1500.95 1002.67 1500.95ZM1002.67 1444.47C1019.38 1444.47 1033.93 1440.66 1046.24 1433.02C1058.56 1425.38 1068.3 1414.47 1075.5 1400.29C1082.7 1386.11 1086.3 1371.31 1086.3 1355.89C1086.3 1340.47 1082.7 1325.68 1075.5 1311.5C1068.3 1297.32 1058.56 1286.41 1046.24 1278.77C1033.93 1271.13 1019.38 1267.31 1002.67 1267.31C985.967 1267.31 971.421 1271.13 959.106 1278.77C946.792 1286.41 937.053 1297.32 929.853 1311.5C922.667 1325.68 919.06 1340.47 919.06 1355.89C919.06 1371.31 922.667 1386.11 929.853 1400.29C937.053 1414.47 946.792 1425.38 959.106 1433.02C971.421 1440.66 985.967 1444.47 1002.67 1444.47Z" fill="white"/>
                  <path d="M1174.8 1181.17H1249.59L1374.33 1411.25H1377.68L1502.41 1181.17H1577.2V1497.7H1514.07V1284.9H1511.92L1400.28 1496.02H1351.75L1240.11 1284.32H1237.96V1497.7H1174.8V1181.17Z" fill="white"/>
                </svg>
                Teams
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex items-center">
            <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
            <span>{formattedDate}</span>
          </div>
          <div className="flex items-center">
            <CalendarClock className="h-4 w-4 mr-2 text-muted-foreground" />
            <span>{formattedTime}</span>
            {isWithin15Min && session.status === 'scheduled' && (
              <Badge variant="outline" className="ml-2 bg-amber-50 text-amber-600 border-amber-200">
                Starting soon
              </Badge>
            )}
          </div>
          <div className="flex items-center">
            <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
            <span>{session.duration} minutes</span>
          </div>
          
          {/* Meeting platform info */}
          {session.meetingType && (
            <div className="flex items-center">
              {session.meetingType === 'teams' ? (
                <svg className="w-4 h-4 mr-2 text-blue-500" viewBox="0 0 22 22" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M20.9182 7.10242C20.5203 5.241 19.8437 4.352 19.1999 3.268L19.197 3.26267C16.9645 -0.232753 11.7362 -0.063036 9.61578 3.542C9.59822 3.56892 9.58066 3.59584 9.5631 3.62325C9.5631 3.62325 9.55259 3.63909 9.54726 3.64692C8.32729 5.60028 6.7413 8.29892 4.96136 11.9967C3.73561 14.5943 2.40126 17.6742 1.07985 21.1657C0.69577 22.2017 -0.31292 24.6806 1.1238 25.8422C4.40125 29.1535 9.22708 23.7051 14.1748 18.0106C19.2169 12.1774 20.7039 11.0119 21.2364 9.43729C21.8502 7.79694 21.2364 7.76085 20.9182 7.10242Z" />
                </svg>
              ) : session.meetingType === 'zoom' ? (
                <svg className="w-4 h-4 mr-2 text-blue-500" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M15.2 11.9998C15.2 12.9179 14.3702 13.6668 13.3333 13.6668H7.33333V10.3332C7.33333 9.41517 8.16316 8.6665 9.2 8.6665H15.2V11.9998ZM16.8667 8.6665H17.7333C18.7702 8.6665 19.6 9.41517 19.6 10.3332V13.6668C19.6 14.5849 18.7702 15.3332 17.7333 15.3332H16.8667V8.6665Z" />
                  <path fillRule="evenodd" clipRule="evenodd" d="M5.2 6.6665C4.53726 6.6665 4 7.20376 4 7.8665V16.1332C4 16.7959 4.53726 17.3332 5.2 17.3332H18.8C19.4627 17.3332 20 16.7959 20 16.1332V7.8665C20 7.20376 19.4627 6.6665 18.8 6.6665H5.2ZM5.2 4.6665C3.43269 4.6665 2 6.09918 2 7.8665V16.1332C2 17.9005 3.43269 19.3332 5.2 19.3332H18.8C20.5673 19.3332 22 17.9005 22 16.1332V7.8665C22 6.09918 20.5673 4.6665 18.8 4.6665H5.2Z" />
                </svg>
              ) : (
                <svg className="w-4 h-4 mr-2 text-gray-500" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M19.5 7.5h-15a1.5 1.5 0 0 0-1.5 1.5v6a1.5 1.5 0 0 0 1.5 1.5h15a1.5 1.5 0 0 0 1.5-1.5V9a1.5 1.5 0 0 0-1.5-1.5Zm-15-1.5h15a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-15a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3Z"/>
                  <path d="M16.53 10.03a.75.75 0 0 1 .22 1.04l-3 4.5a.75.75 0 0 1-1.06.13l-1.73-1.44-1.41 1.88a.75.75 0 0 1-1.2-.9l2-2.66a.75.75 0 0 1 1.02-.13l1.7 1.42 2.43-3.65a.75.75 0 0 1 1.04-.22Z"/>
                </svg>
              )}
              <span className="text-muted-foreground">
                Meeting Type: {session.meetingType.charAt(0).toUpperCase() + session.meetingType.slice(1)}
              </span>
            </div>
          )}
          
          {/* Display Teams meeting card if available */}
          {session.meetingUrl && session.meetingType === 'teams' && (
            <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-md">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium text-blue-800 flex items-center">
                    <svg className="w-4 h-4 mr-2" viewBox="0 0 2228 2500" fill="#5059C9" xmlns="http://www.w3.org/2000/svg">
                      <path d="M2191.7 670.45C2148.31 468.015 2074.22 372.788 2005.02 257.95L2004.73 257.398C1766.44 -127.645 1208.2 -109.144 985.365 286.301C983.43 289.103 981.495 291.904 979.56 294.972C979.56 294.972 978.46 296.628 977.924 297.446C848.727 498.755 681.742 777.787 493.412 1127.76C364.49 1373.32 222.905 1659.41 83.9225 1989.87C43.1385 2087.43 -71.6095 2321.55 65.1555 2432.08C406.207 2745.34 936.351 2231.24 1459.54 1695.68C1994.66 1145.45 2151.18 1035.18 2207.2 887.45C2270.93 733.357 2207.2 729.89 2191.7 670.45Z" />
                    </svg>
                    Microsoft Teams Meeting
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">Join this coaching session online</p>
                </div>
                <a 
                  href={session.meetingUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center justify-center rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 focus-visible:outline-none"
                >
                  Join Meeting
                </a>
              </div>
            </div>
          )}
          
          {/* Calendar invite status */}
          {session.status === 'scheduled' && (
            <div className="flex items-center mt-1">
              {session.calendarInviteSent ? (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2 text-green-500" />
                  <span className="text-muted-foreground">Calendar invite sent</span>
                </>
              ) : (
                <>
                  <Clock className="h-4 w-4 mr-2 text-amber-500" />
                  <span className="text-muted-foreground">No calendar invite sent</span>
                </>
              )}
            </div>
          )}
          
          {session.notes && (
            <div className="mt-4">
              <h4 className="text-sm font-medium mb-1">Notes:</h4>
              <p className="text-sm text-muted-foreground">{session.notes}</p>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-2">
        <div className="flex justify-between w-full">
          <Button variant="outline" asChild>
            <Link to={`/coaching-sessions/${session.id}`}>View Details</Link>
          </Button>
          
          {session.status === 'scheduled' && isInFuture && onEditSession && (
            <Button 
              variant="outline" 
              size="icon" 
              onClick={(e) => {
                e.preventDefault();
                onEditSession(session);
              }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-pencil">
                <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
                <path d="m15 5 4 4"/>
              </svg>
            </Button>
          )}
        </div>
        
        {session.status === 'scheduled' && isInFuture && (
          <div className="w-full">
            {session.meetingUrl ? (
              <Button asChild className="w-full">
                <a href={session.meetingUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center">
                  {session.meetingType === 'teams' && (
                    <svg className="w-4 h-4 mr-2" viewBox="0 0 2228 2500" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                      <path d="M2191.7 670.45C2148.31 468.015 2074.22 372.788 2005.02 257.95L2004.73 257.398C1766.44 -127.645 1208.2 -109.144 985.365 286.301C983.43 289.103 981.495 291.904 979.56 294.972C979.56 294.972 978.46 296.628 977.924 297.446C848.727 498.755 681.742 777.787 493.412 1127.76C364.49 1373.32 222.905 1659.41 83.9225 1989.87C43.1385 2087.43 -71.6095 2321.55 65.1555 2432.08C406.207 2745.34 936.351 2231.24 1459.54 1695.68C1994.66 1145.45 2151.18 1035.18 2207.2 887.45C2270.93 733.357 2207.2 729.89 2191.7 670.45Z" />
                    </svg>
                  )}
                  Join Meeting
                </a>
              </Button>
            ) : (
              <CalendarInviteButton sessionId={session.id} />
            )}
          </div>
        )}
      </CardFooter>
    </Card>
  );
}

interface Coach {
  id: number;
  userId: number;
  name: string;
  bio: string;
  expertiseAreas: string[];
  languages: string[];
  location: string;
  hourlyRate: number;
  currency: string;
  availabilitySchedule?: {
    day: string;
    slots: { start: string; end: string }[];
  }[];
  isActive: boolean;
  user?: {
    id: number;
    username: string;
    email: string;
    displayName: string;
  };
}

const sessionFormSchema = z.object({
  coachId: z.number({
    required_error: "Please select a coach",
  }),
  scheduledAt: z.string({
    required_error: "Please select a date and time",
  }).refine((val) => {
    // Validate date is in the future
    const date = new Date(val);
    return isValid(date) && isAfter(date, new Date());
  }, {
    message: "Date and time must be in the future",
  }),
  duration: z.number({
    required_error: "Please select a duration",
  }).min(15, {
    message: "Duration must be at least 15 minutes",
  }),
  topic: z.string().optional(),
  notes: z.string().optional(),
  meetingType: z.enum(['teams', 'zoom', 'other'], {
    required_error: "Please select a meeting type",
  }),
});

type SessionFormValues = z.infer<typeof sessionFormSchema>;

function ScheduleSessionForm({ onScheduled }: { onScheduled: () => void }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState<string>(""); 
  const [selectedCoach, setSelectedCoach] = useState<Coach | null>(null);
  const [availableSlots, setAvailableSlots] = useState<{time: string, label: string}[]>([]);
  
  // Fetch coaches
  const { data: coaches, isLoading: loadingCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
  });
  
  const form = useForm<SessionFormValues>({
    resolver: zodResolver(sessionFormSchema),
    defaultValues: {
      coachId: undefined,
      scheduledAt: "",
      duration: 60,
      topic: "",
      notes: "",
      meetingType: "teams",
    },
  });
  
  const watchCoachId = form.watch("coachId");
  
  // When coach selection changes, update selectedCoach and reset date/time
  useEffect(() => {
    if (watchCoachId && coaches) {
      const coach = coaches.find(c => c.id === watchCoachId);
      if (coach) {
        setSelectedCoach(coach);
        form.setValue("scheduledAt", "");
        setSelectedDate("");
      }
    }
  }, [watchCoachId, coaches, form]);
  
  // When date changes, calculate available slots
  useEffect(() => {
    if (selectedDate && selectedCoach?.availabilitySchedule) {
      const date = parse(selectedDate, 'yyyy-MM-dd', new Date());
      const day = format(date, 'EEEE').toLowerCase();
      
      // Find the coach's availability for this day
      const daySchedule = selectedCoach.availabilitySchedule.find(
        schedule => schedule.day.toLowerCase() === day
      );
      
      if (daySchedule && daySchedule.slots.length > 0) {
        // Create available time slots from the schedule
        const slots = daySchedule.slots.flatMap(slot => {
          const startTime = parse(slot.start, 'HH:mm', date);
          const endTime = parse(slot.end, 'HH:mm', date);
          
          // Create 30-minute slots
          const timeSlots = [];
          let currentTime = startTime;
          
          while (currentTime < endTime) {
            const timeString = format(currentTime, 'HH:mm');
            const formattedTime = format(currentTime, 'h:mm a');
            
            timeSlots.push({
              time: timeString,
              label: formattedTime,
            });
            
            // Add 30 minutes for next slot
            currentTime = addDays(currentTime, 0.5/24); // 30 minutes in days
          }
          
          return timeSlots;
        });
        
        setAvailableSlots(slots);
      } else {
        // No availability for this day
        setAvailableSlots([]);
      }
    }
  }, [selectedDate, selectedCoach]);
  
  const scheduleMutation = useMutation({
    mutationFn: async (data: SessionFormValues) => {
      try {
        // Format the date and time properly
        let scheduledDateTime = data.scheduledAt;
        
        // If separate date and time selection, combine them
        if (selectedDate && scheduledDateTime && !scheduledDateTime.includes('T')) {
          scheduledDateTime = `${selectedDate}T${scheduledDateTime}`;
        }
        
        // Create the session data
        const sessionData = {
          ...data,
          scheduledAt: scheduledDateTime,
          userId: user?.id,
          status: "scheduled",
        };
        
        console.log("Submitting session data:", sessionData);
        
        const response = await fetch("/api/coaching-sessions", { 
          method: "POST", 
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(sessionData)
        });
        
        const result = await response.json();
        
        if (!response.ok) {
          throw new Error(result.message || "Failed to schedule session");
        }
        
        return result;
      } catch (error) {
        console.error("Session scheduling error:", error);
        throw error;
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
      // Show success message with calendar invite option
      toast({
        title: "Session scheduled successfully!",
        description: "Your coaching session has been confirmed. You can generate a Microsoft Teams meeting invite now or later.",
        action: (
          <ToastAction 
            altText="Generate Teams invite" 
            onClick={() => handleGenerateCalendarInvite(data.data.id)}
          >
            Create Teams Meeting
          </ToastAction>
        ),
        duration: 8000, // Show for longer to give user time to click
      });
      
      form.reset();
      onScheduled();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to schedule session",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Handle generating calendar invite after session creation
  const handleGenerateCalendarInvite = async (sessionId: number) => {
    try {
      const response = await fetch(`/api/calendar/coaching-session/${sessionId}/calendar-invite`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        }
      });
      
      const result = await response.json();
      
      if (result.success) {
        toast({
          title: "Calendar invite sent",
          description: "Teams meeting has been created and calendar invites have been sent",
        });
        // Refresh the sessions data
        queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
      } else {
        throw new Error(result.error || "Failed to create calendar invite");
      }
    } catch (error) {
      console.error("Calendar invite error:", error);
      toast({
        title: "Failed to send calendar invite",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive",
      });
      
      // Check if it's a Microsoft Teams configuration error
      if (error instanceof Error && error.message.includes("Microsoft Teams")) {
        toast({
          title: "Microsoft Teams Configuration Required",
          description: "Microsoft Teams integration requires proper API credentials. Please contact your administrator.",
          variant: "destructive",
          duration: 10000,
          action: user?.isAdmin ? (
            <ToastAction 
              altText="Configure Teams" 
              onClick={() => window.open("/teams-config", "_blank")}
            >
              Configure Teams
            </ToastAction>
          ) : undefined,
        });
      }
    }
  };
  
  const onSubmit = (data: SessionFormValues) => {
    scheduleMutation.mutate(data);
  };
  
  // Generate time slots for the selected date
  const timeSlots = availableSlots.length > 0 
    ? availableSlots 
    : Array.from({ length: 8 }).map((_, i) => {
        const hour = 9 + i;
        return {
          time: `${hour}:00`,
          label: `${hour % 12 || 12}:00 ${hour >= 12 ? 'PM' : 'AM'}`,
        };
      });

  return (
    <div className="py-4">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="coachId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Coach</FormLabel>
                <Select
                  disabled={loadingCoaches}
                  onValueChange={(value) => field.onChange(parseInt(value))}
                  value={field.value?.toString()}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a coach" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {loadingCoaches ? (
                      <div className="flex items-center justify-center p-4">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span className="ml-2">Loading coaches...</span>
                      </div>
                    ) : coaches?.length ? (
                      coaches.map((coach) => (
                        <SelectItem key={coach.id} value={coach.id.toString()}>
                          {coach.name}
                        </SelectItem>
                      ))
                    ) : (
                      <div className="p-2 text-center text-sm">No coaches available</div>
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {selectedCoach && (
            <div className="rounded-lg border p-3 shadow-sm">
              <div className="flex flex-col gap-1">
                <h3 className="font-medium">{selectedCoach.name}</h3>
                <p className="text-sm text-muted-foreground">{selectedCoach.bio}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {selectedCoach.expertiseAreas?.map((area) => (
                    <Badge key={area} variant="secondary">{area}</Badge>
                  ))}
                </div>
              </div>
            </div>
          )}
          
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              control={form.control}
              name="scheduledAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      min={format(addDays(new Date(), 1), 'yyyy-MM-dd')}
                      {...field}
                      onChange={(e) => {
                        field.onChange(e.target.value);
                        setSelectedDate(e.target.value);
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="scheduledAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Time</FormLabel>
                  <Select
                    disabled={!selectedDate}
                    onValueChange={(value) => {
                      const fullDateTime = `${selectedDate}T${value}:00`;
                      field.onChange(fullDateTime);
                    }}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a time" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {availableSlots.length === 0 && selectedDate ? (
                        <div className="p-2 text-center text-sm">
                          No available slots for this date
                        </div>
                      ) : (
                        timeSlots.map((slot) => (
                          <SelectItem key={slot.time} value={slot.time}>
                            {slot.label}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          
          <FormField
            control={form.control}
            name="duration"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Duration (minutes)</FormLabel>
                <Select
                  onValueChange={(value) => field.onChange(parseInt(value))}
                  defaultValue={field.value.toString()}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select duration" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="30">30 minutes</SelectItem>
                    <SelectItem value="45">45 minutes</SelectItem>
                    <SelectItem value="60">60 minutes</SelectItem>
                    <SelectItem value="90">90 minutes</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="topic"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Topic</FormLabel>
                <FormControl>
                  <Input placeholder="What would you like to discuss?" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Notes</FormLabel>
                <FormControl>
                  <Textarea 
                    placeholder="Add any additional notes or questions for your coach" 
                    className="min-h-[80px]"
                    {...field} 
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="meetingType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Meeting Type</FormLabel>
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    className="flex space-x-4"
                  >
                    <FormItem className="flex items-center space-x-2 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="teams" />
                      </FormControl>
                      <FormLabel className="font-normal">Microsoft Teams</FormLabel>
                    </FormItem>
                    <FormItem className="flex items-center space-x-2 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="zoom" />
                      </FormControl>
                      <FormLabel className="font-normal">Zoom</FormLabel>
                    </FormItem>
                    <FormItem className="flex items-center space-x-2 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="other" />
                      </FormControl>
                      <FormLabel className="font-normal">Other</FormLabel>
                    </FormItem>
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="submit"
              disabled={scheduleMutation.isPending}
            >
              {scheduleMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Scheduling...
                </>
              ) : (
                "Schedule Session"
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

// Edit session form component
function EditSessionForm({ session, onUpdated, onCancel }: { 
  session: CoachingSession, 
  onUpdated: () => void,
  onCancel: () => void
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Create a date string in the format expected by the input type="datetime-local"
  const dateTimeString = new Date(session.scheduledAt).toISOString().slice(0, 16);
  
  const editSessionSchema = z.object({
    scheduledAt: z.string({
      required_error: "Please select a date and time",
    }).refine((val) => {
      const date = new Date(val);
      return isValid(date) && isAfter(date, new Date());
    }, {
      message: "Date and time must be in the future",
    }),
    duration: z.number({
      required_error: "Please select a duration",
    }).min(15, {
      message: "Duration must be at least 15 minutes",
    }),
    topic: z.string().optional(),
    notes: z.string().optional(),
    meetingType: z.enum(['teams', 'zoom', 'meet', 'in-person'], {
      required_error: "Please select a meeting type",
    }),
  });
  
  type EditSessionValues = z.infer<typeof editSessionSchema>;
  
  const form = useForm<EditSessionValues>({
    resolver: zodResolver(editSessionSchema),
    defaultValues: {
      scheduledAt: dateTimeString,
      duration: session.duration,
      topic: session.topic || "",
      notes: session.notes || "",
      meetingType: session.meetingType,
    },
  });
  
  const updateMutation = useMutation({
    mutationFn: async (data: EditSessionValues) => {
      const response = await fetch(`/api/coaching-sessions/${session.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.message || "Failed to update session");
      }
      
      return result;
    },
    onSuccess: () => {
      toast({
        title: "Session updated",
        description: "Your coaching session has been updated successfully.",
      });
      
      // Refresh the sessions data
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
      onUpdated();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update session",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  const onSubmit = (data: EditSessionValues) => {
    updateMutation.mutate(data);
  };
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="scheduledAt"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date and Time</FormLabel>
              <FormControl>
                <Input
                  type="datetime-local"
                  {...field}
                  min={format(new Date(), "yyyy-MM-dd'T'HH:mm")}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="duration"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Duration (minutes)</FormLabel>
              <Select
                onValueChange={(value) => field.onChange(parseInt(value))}
                defaultValue={field.value.toString()}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="15">15 minutes</SelectItem>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="45">45 minutes</SelectItem>
                  <SelectItem value="60">60 minutes</SelectItem>
                  <SelectItem value="90">90 minutes</SelectItem>
                  <SelectItem value="120">120 minutes</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="topic"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Topic</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Meeting topic" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Session Notes</FormLabel>
              <FormControl>
                <Textarea {...field} placeholder="What would you like to discuss?" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="meetingType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Meeting Type</FormLabel>
              <Select
                value={field.value}
                onValueChange={field.onChange}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select meeting type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="teams">Microsoft Teams</SelectItem>
                  <SelectItem value="zoom">Zoom</SelectItem>
                  <SelectItem value="meet">Google Meet</SelectItem>
                  <SelectItem value="in-person">In Person</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground mt-1">
                Calendar invites will be generated for online meetings
              </p>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-between pt-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={updateMutation.isPending}>
            {updateMutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Update Session
          </Button>
        </div>
      </form>
    </Form>
  );
}

function SkeletonCard() {
  return (
    <Card className="mb-4">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32 mt-2" />
          </div>
          <Skeleton className="h-5 w-24" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex items-center">
            <Skeleton className="h-4 w-4 mr-2" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="flex items-center">
            <Skeleton className="h-4 w-4 mr-2" />
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="flex items-center">
            <Skeleton className="h-4 w-4 mr-2" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="mt-4">
            <Skeleton className="h-4 w-16 mb-1" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3 mt-1" />
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-10 w-32" />
      </CardFooter>
    </Card>
  );
}

export default function CoachingSessionsPage() {
  const [activeTab, setActiveTab] = useState<string>('upcoming');
  const [editingSession, setEditingSession] = useState<CoachingSession | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  const { data: sessionResponse, isLoading, error } = useQuery({
    queryKey: ['/api/coaching-sessions'],
    refetchOnWindowFocus: false,
  });

  if (error) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <Alert variant="destructive">
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              Failed to load coaching sessions. Please try again later.
            </AlertDescription>
          </Alert>
        </div>
      </DashboardLayout>
    );
  }

  // Handle different response formats gracefully
  let sessionsArray: CoachingSession[] = [];
  
  if (sessionResponse) {
    if (Array.isArray(sessionResponse)) {
      sessionsArray = sessionResponse as CoachingSession[];
    } else if (typeof sessionResponse === 'object') {
      const responseObj = sessionResponse as any;
      if (responseObj.success && Array.isArray(responseObj.data)) {
        sessionsArray = responseObj.data;
      } else if (responseObj.data && Array.isArray(responseObj.data)) {
        sessionsArray = responseObj.data;
      }
    }
  }
  
  const upcomingSessions = sessionsArray.filter(
    (session) => 
      session.status === 'scheduled' && 
      new Date(session.scheduledAt) > new Date()
  );
  
  const pastSessions = sessionsArray.filter(
    (session) => 
      session.status === 'completed' || 
      (session.status === 'scheduled' && new Date(session.scheduledAt) < new Date())
  );
  
  const cancelledSessions = sessionsArray.filter(
    (session) => session.status === 'cancelled'
  );

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Coaching Sessions</h1>
          <Dialog>
            <DialogTrigger asChild>
              <Button>Schedule New Session</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Schedule a Coaching Session</DialogTitle>
                <DialogDescription>
                  Choose a coach and time slot for your coaching session.
                </DialogDescription>
              </DialogHeader>
              <ScheduleSessionForm onScheduled={() => {
                setActiveTab('upcoming');
              }} />
            </DialogContent>
          </Dialog>
        </div>

        <Tabs defaultValue="upcoming" value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="upcoming">
              Upcoming
              {upcomingSessions.length > 0 && 
                <Badge variant="secondary" className="ml-2">{upcomingSessions.length}</Badge>
              }
            </TabsTrigger>
            <TabsTrigger value="past">
              Past
              {pastSessions.length > 0 && 
                <Badge variant="secondary" className="ml-2">{pastSessions.length}</Badge>
              }
            </TabsTrigger>
            <TabsTrigger value="cancelled">
              Cancelled
              {cancelledSessions.length > 0 && 
                <Badge variant="secondary" className="ml-2">{cancelledSessions.length}</Badge>
              }
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming">
            {isLoading ? (
              <div className="space-y-4">
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : upcomingSessions.length > 0 ? (
              <div className="space-y-4">
                {upcomingSessions.map((session: CoachingSession) => (
                  <SessionCard 
                    key={session.id} 
                    session={session} 
                    onEditSession={(session) => {
                      setEditingSession(session);
                      setEditDialogOpen(true);
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <h3 className="text-lg font-medium mb-2">No upcoming sessions</h3>
                <p className="text-muted-foreground mb-6">
                  You don't have any upcoming coaching sessions scheduled.
                </p>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button>Schedule Your First Session</Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                      <DialogTitle>Schedule a Coaching Session</DialogTitle>
                      <DialogDescription>
                        Choose a coach and time slot for your coaching session.
                      </DialogDescription>
                    </DialogHeader>
                    <ScheduleSessionForm onScheduled={() => {
                      setActiveTab('upcoming');
                    }} />
                  </DialogContent>
                </Dialog>
              </div>
            )}
          </TabsContent>

          <TabsContent value="past">
            {isLoading ? (
              <div className="space-y-4">
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : pastSessions.length > 0 ? (
              <div className="space-y-4">
                {pastSessions.map((session: CoachingSession) => (
                  <SessionCard key={session.id} session={session} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <h3 className="text-lg font-medium">No past sessions</h3>
                <p className="text-muted-foreground">
                  You haven't completed any coaching sessions yet.
                </p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="cancelled">
            {isLoading ? (
              <div className="space-y-4">
                <SkeletonCard />
              </div>
            ) : cancelledSessions.length > 0 ? (
              <div className="space-y-4">
                {cancelledSessions.map((session: CoachingSession) => (
                  <SessionCard key={session.id} session={session} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <h3 className="text-lg font-medium">No cancelled sessions</h3>
                <p className="text-muted-foreground">
                  You don't have any cancelled coaching sessions.
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>
        
        {/* Edit Session Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Edit Coaching Session</DialogTitle>
              <DialogDescription>
                Update the details of your coaching session.
              </DialogDescription>
            </DialogHeader>
            {editingSession && (
              <EditSessionForm 
                session={editingSession} 
                onUpdated={() => {
                  setEditDialogOpen(false);
                  setEditingSession(null);
                }}
                onCancel={() => {
                  setEditDialogOpen(false);
                  setEditingSession(null);
                }}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}