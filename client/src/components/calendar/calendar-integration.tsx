import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import {
  Calendar,
  Clock,
  Settings,
  ExternalLink,
  Check,
  X,
  AlertCircle,
  RefreshCw,
  Eye,
  EyeOff,
  Globe,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CoachProfile } from "@/pages/coach-dashboard-updated";
import { format, parseISO } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fancyDateFormat } from "../../../../shared/utils";
interface CalendarSettings {
  autoSyncEnabled: boolean;
  syncFrequency: number;
  bufferBefore: number;
  bufferAfter: number;
  maxBookingAdvance: number;
  minBookingAdvance: number;
  workingHours: {
    [key: string]: {
      enabled: boolean;
      startTime: string;
      endTime: string;
    };
  };
  blackoutDates: Array<{
    startDate: string;
    endDate: string;
    reason?: string;
  }>;
  lastSyncAt?: string;
  calendarSyncStatus: "active" | "paused" | "error";
}

interface CalendarAccount {
  provider: "google" | "microsoft";
  email: string;
  connectedAt: string;
  isExpired: boolean;
}

interface AvailabilitySlot {
  id: number;
  startTime: string;
  endTime: string;
  status: "available" | "published" | "booked" | "blocked";
  slotType: "calendar_free" | "manual" | "recurring";
  metadata?: any;
  date?: string;
}

export function CalendarIntegration({
  coachProfile,
  addAvailabilityMutation,
  isEditable,
}: {
  coachProfile: CoachProfile;
  addAvailabilityMutation: any;
  isEditable: boolean;
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [showSettings, setShowSettings] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [startTime, setStartTime] = useState();
  const [endTime, setEndTime] = useState();
  // Fetch connected calendar accounts
  const { data: connectedAccounts, isLoading: accountsLoading } = useQuery({
    queryKey: ["/api/calendar-auth/connected"],
    queryFn: async () => {
      const response = await fetch("/api/calendar-auth/connected");
      const data = await response.json();
      return data.success ? data.data : [];
    },
  });

  // Fetch calendar settings
  const { data: calendarSettings, isLoading: settingsLoading } = useQuery({
    queryKey: ["/api/coach/calendar/settings"],
    queryFn: async () => {
      const response = await fetch("/api/coach/calendar/settings");
      const data = await response.json();
      return data.success ? data.data : null;
    },
  });

  // Fetch availability summary
  // const { data: availabilitySummary, isLoading: summaryLoading } = useQuery({
  //   queryKey: ["/api/coach/calendar/availability-summary"],
  //   queryFn: async () => {
  //     const response = await fetch("/api/coach/calendar/availability-summary");
  //     const data = await response.json();
  //     return data.success ? data.data : null;
  //   },
  // });

  // Fetch available slots
  const { data: availableSlots, isLoading: slotsLoading } = useQuery({
    queryKey: ["/api/coach/calendar/available-slots"],
    queryFn: async () => {
      const response = await fetch("/api/coach/calendar/available-slots");
      const data = await response.json();
      return data.success ? data.data : [];
    },
  });

  // Fetch published slots
  // const { data: publishedSlots } = useQuery({
  //   queryKey: ["/api/coach/calendar/published-slots"],
  //   queryFn: async () => {
  //     const response = await fetch("/api/coach/calendar/published-slots");
  //     const data = await response.json();
  //     return data.success ? data.data : [];
  //   },
  // });

  // Calendar sync mutation
  const syncCalendarMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/coach/calendar/sync", {
        method: "POST",
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Sync failed");
      return data.data;
    },
    onSuccess: (data) => {
      toast({
        title: "Calendar Synced Successfully",
        description: `${data.slotsDetected} slots detected, ${data.slotsCreated} new slots created`,
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/coach/calendar/available-slots"],
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/coach/calendar/availability-summary"],
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Sync Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Publish slots mutation
  const publishSlotsMutation = useMutation({
    mutationFn: async (slotIds: number[]) => {
      const response = await fetch("/api/coach/calendar/publish-slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slotIds }),
      });
      const data = await response.json();
      if (!data.success)
        throw new Error(data.message || "Failed to publish slots");
      return data.data;
    },
    onSuccess: (data) => {
      toast({
        title: "Slots Published",
        description: `${data.publishedCount} slots are now available for booking`,
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/coach/calendar/available-slots"],
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/coach/calendar/published-slots"],
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/coach/calendar/availability-summary"],
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Publish Slots",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Settings update mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (settings: Partial<CalendarSettings>) => {
      const response = await fetch("/api/coach/calendar/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await response.json();
      if (!data.success)
        throw new Error(data.message || "Failed to update settings");
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/coach/calendar/settings"],
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Update Settings",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // const disconnectCalendarMutation = async (
  //   provider: "google" | "microsoft",
  // ) => {
  //   try {
  //     const response = await fetch(
  //       `/api/calendar-auth/${provider}/disconnect`,
  //       {
  //         method: "DELETE",
  //       },
  //     );
  //     const data = await response.json();

  //     if (data.success) {
  //       toast({
  //         title: `${provider} calendar disconnected`,
  //       });
  //       queryClient.invalidateQueries({
  //         queryKey: ["/api/calendar-auth/connected"],
  //       });
  //     } else {
  //       toast({
  //         title: "Failed to disconnect",
  //         description: "Failed to disconnect calendar",
  //         variant: "destructive",
  //       });
  //     }
  //   } catch (error) {
  //     toast({
  //       title: "Connection Error",
  //       description: "Failed to disconnect calendar",
  //       variant: "destructive",
  //     });
  //   }
  // };
  // Handle adding new availability slot
  const handleAddAvailabilitySlot = (slots: AvailabilitySlot[]) => {
    if (!slots.length) {
      toast({
        title: "Error",
        description: "No slot found.",
        variant: "destructive",
      });
      return;
    }

    // Prepare the update data
    const availabilitySlots = [
      ...(coachProfile?.availability?.availabilitySlots || []),
    ];
    for (const availabilitySlot of slots) {
      // // Validate that end time is after start time
      // if (availabilitySlot.startTime >= availabilitySlot.endTime) {
      //   toast({
      //     title: "Error",
      //     description: "End time must be after start time.",
      //     variant: "destructive",
      //   });

      //   return;
      // }

      // // Validate that the slot is not in the past
      // const now = new Date();
      // const formattedDate = format(selectedDate, "yyyy-MM-dd");
      // const slotDateTime = new Date(`${formattedDate}T${startTime}`);

      // if (slotDateTime < now) {
      //   toast({
      //     title: "Error",
      //     description: "Cannot create availability slots in the past.",
      //     variant: "destructive",
      //   });
      //   return;
      // }

      // Add the new slot
      availabilitySlots.push({
        date: availabilitySlot.date || "",
        startTime: availabilitySlot?.startTime,
        endTime: availabilitySlot?.endTime,
        status: "available",
      });
    }

    // Update the coach profile
    addAvailabilityMutation.mutate({
      availability: {
        ...coachProfile?.availability,
        availabilitySlots,
      },
    });
  };
  const renderOverviewTab = () => {
    const connectCalendar = async (provider: "google" | "microsoft") => {
      try {
        const response = await fetch(`/api/calendar-auth/${provider}/connect`);
        const data = await response.json();

        if (data.success) {
          window.location.href = data.data.authUrl;
        } else {
          toast({
            title: "Connection Failed",
            description: "Failed to initiate calendar connection",
            variant: "destructive",
          });
        }
      } catch (error) {
        toast({
          title: "Connection Error",
          description: "Failed to connect to calendar provider",
          variant: "destructive",
        });
      }
    };

    //   const disconnectCalendarMutation = useMutation({
    //     mutationFn: async (provider: "google" | "microsoft") => {
    //       const response = await fetch(
    //         `/api/calendar-auth/${provider}/disconnect`,
    //         {
    //           method: "DELETE",
    //         },
    //       );
    //       const data = await response.json();

    //       if (!data.success) {

    //         toast({
    //           title: "Failed to disconnect",
    //           description: "Failed to disconnect calendar",
    //           variant: "destructive",
    //         });
    //       }
    //       return data.data;
    //     },
    //     onSuccess: (_, provider) => {
    //       toast({
    //         title: `${provider} calendar disconnected`,
    //       });
    //       queryClient.invalidateQueries({
    //         queryKey: ["/api/calendar-auth/connected"],
    //       });
    //     },
    //     onError: (error: Error) => {
    //       console.log('disconnect calendar ',error);
    //       toast({
    //         title: "Connection Error",
    //         description: "Failed to disconnect calendar",
    //         variant: "destructive",
    //       });
    //     },
    //   });
    // const refreshAccountMutation = useMutation({
    //   mutationFn: async () => {
    //     const response = await fetch("/api/calendar-auth/google/refresh", {
    //       method: "POST",
    //     });
    //     const data = await response.json();
    //     if (!data.success) throw new Error(data.message || "Refresh failed");
    //     return data.data;
    //   },
    //   onSuccess: (data) => {
    //     queryClient.invalidateQueries({
    //       queryKey: ["/api/calendar-auth/connected"],
    //     });
    //   },
    //   onError: (error: Error) => {
    //     toast({
    //       title: "Refresh Failed",
    //       description: error.message,
    //       variant: "destructive",
    //     });
    //   },
    // });
    // useEffect(() => {
    //   if (connectedAccounts?.length > 0) {
    //     try {
    //       const connectedAccount = connectedAccounts.find(
    //         (account: CalendarAccount) => account.provider === "google",
    //       );
    //       if (connectedAccount?.isExpired) {
    //         refreshAccountMutation.mutate();
    //       }
    //     } catch (e) {
    //       console.log("error refreshing account", e);
    //     }
    //   }
    // }, [connectedAccounts]);
    return (
      <div className="space-y-6">
        {/* Connection Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              Calendar Connections
            </CardTitle>
          </CardHeader>
          <CardContent>
            {accountsLoading ? (
              <div className="space-y-2">
                <div className="h-4 bg-muted rounded animate-pulse"></div>
                <div className="h-4 bg-muted rounded w-3/4 animate-pulse"></div>
              </div>
            ) : connectedAccounts && connectedAccounts.length > 0 ? (
              <div className="space-y-4">
                {connectedAccounts.map(
                  (account: CalendarAccount, index: number) => (
                    <div key={index} className="">
                      <ConnectedAccount
                        isEditable={isEditable}
                        account={account}
                        key={index}
                      />
                      {isEditable && connectedAccounts.length === 1 ? (
                        <div className="flex gap-2 justify-end mt-4">
                          <Button
                            onClick={() =>
                              connectCalendar(
                                account.provider === "google"
                                  ? "microsoft"
                                  : "google",
                              )
                            }
                          >
                            Connect{" "}
                            {account.provider === "google"
                              ? "Microsoft"
                              : "Google"}{" "}
                            Calendar
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  ),
                )}
              </div>
            ) : (
              <div className="text-center py-6">
                <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">
                  No Calendars Connected
                </h3>
                <p className="text-muted-foreground mb-4">
                  Connect your Google or Microsoft calendar to automatically
                  detect available time slots
                </p>
                <div className="flex gap-2 justify-center">
                  <Button
                    onClick={() => connectCalendar("google")}
                    variant="outline"
                  >
                    Connect Google Calendar
                  </Button>
                  <Button
                    onClick={() => connectCalendar("microsoft")}
                    variant="outline"
                  >
                    Connect Microsoft Calendar
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Availability Summary */}
        {/* {availabilitySummary && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Availability Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 border rounded-lg">
                  <div className="text-2xl font-bold">
                    {availabilitySummary.summary?.available || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Available Slots
                  </div>
                </div>
                <div className="text-center p-4 border rounded-lg">
                  <div className="text-2xl font-bold">
                    {availabilitySummary.summary?.published || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Published Slots
                  </div>
                </div>
                <div className="text-center p-4 border rounded-lg">
                  <div className="text-2xl font-bold">
                    {availabilitySummary.summary?.booked || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Booked Slots
                  </div>
                </div>
                <div className="text-center p-4 border rounded-lg">
                  <div className="text-2xl font-bold">
                    {availabilitySummary.summary?.blocked || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Blocked Slots
                  </div>
                </div>
              </div>

              {availabilitySummary.settings && (
                <div className="mt-4 p-3 bg-muted rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">Auto Sync</span>
                    <Badge
                      variant={
                        availabilitySummary.settings.autoSyncEnabled
                          ? "default"
                          : "outline"
                      }
                    >
                      {availabilitySummary.settings.autoSyncEnabled
                        ? "Enabled"
                        : "Disabled"}
                    </Badge>
                  </div>
                  {availabilitySummary.settings.lastSyncAt && (
                    <p className="text-sm text-muted-foreground">
                      Last synced:{" "}
                      {new Date(
                        availabilitySummary.settings.lastSyncAt,
                      ).toLocaleString()}
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )} */}

        {/* Quick Actions */}
        {isEditable && (
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Button
                  onClick={() => syncCalendarMutation.mutate()}
                  disabled={
                    syncCalendarMutation.isPending || !connectedAccounts?.length
                  }
                  className="h-auto p-4 flex flex-col items-center gap-2"
                >
                  <RefreshCw
                    className={`h-5 w-5 ${syncCalendarMutation.isPending ? "animate-spin" : ""}`}
                  />
                  <span>Sync Calendar</span>
                  <span className="text-xs opacity-75">
                    Detect new available slots
                  </span>
                </Button>

                <Button
                  variant="outline"
                  onClick={() => setActiveTab("settings")}
                  className="h-auto p-4 flex flex-col items-center gap-2"
                >
                  <Settings className="h-5 w-5" />
                  <span>Calendar Settings</span>
                  <span className="text-xs opacity-75">
                    Configure sync preferences
                  </span>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
  };

  const renderSlotsTab = () => (
    <div className="space-y-6">
      {/* Available Slots (Not Yet Published) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Available Slots</CardTitle>
            <p className="text-sm text-muted-foreground">
              Detected free time slots from your calendar
            </p>
          </div>
          <Button
            onClick={() => syncCalendarMutation.mutate()}
            disabled={syncCalendarMutation.isPending}
            size="sm"
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${syncCalendarMutation.isPending ? "animate-spin" : ""}`}
            />
            Sync
          </Button>
        </CardHeader>
        <CardContent>
          {slotsLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 bg-muted rounded animate-pulse"
                ></div>
              ))}
            </div>
          ) : availableSlots && availableSlots.length > 0 ? (
            <div className="space-y-3">
              {availableSlots.map((slot: AvailabilitySlot) => (
                <div
                  key={slot.id}
                  className="flex items-center sm:justify-between p-3 border rounded-lg sm:flex-row flex-col gap-4"
                >
                  <div>
                    <p className="font-medium">
                      {fancyDateFormat(slot?.date || "")}
                      {/* {new Date(slot?.date).toLocaleDateString()} */}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {slot.startTime} - {slot.endTime}
                      {/* {new Date(slot.startTime).toLocaleTimeString()} -{" "}
                      {new Date(slot.endTime).toLocaleTimeString()} {"calendarProvider":"google","bufferBefore":15,"bufferAfter":0}*/}
                    </p>
                    <Badge variant="outline" className="mt-1">
                      {slot.slotType.replace("_", " ")}
                    </Badge>
                    <Badge
                      className="ml-2"
                      variant={
                        slot?.metadata?.calendarProvider === "google"
                          ? "default"
                          : "secondary"
                      }
                    >
                      {slot?.metadata?.calendarProvider === "google"
                        ? "Google"
                        : "Microsoft"}
                    </Badge>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      publishSlotsMutation.mutate([slot.id]);
                      handleAddAvailabilitySlot([slot]);
                    }}
                    disabled={publishSlotsMutation.isPending}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Publish
                  </Button>
                </div>
              ))}

              {availableSlots.length > 1 && (
                <div className="pt-3 border-t">
                  <Button
                    onClick={() =>
                      publishSlotsMutation.mutate(
                        availableSlots.map((s: AvailabilitySlot) => s.id),
                      )
                    }
                    disabled={publishSlotsMutation.isPending}
                    className="w-full"
                  >
                    Publish All {availableSlots.length} Slots
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-6">
              <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">
                No available slots detected
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Sync your calendar to detect new available time slots
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Published Slots */}
      {/* <Card>
        <CardHeader>
          <CardTitle>Published Slots</CardTitle>
          <p className="text-sm text-muted-foreground">
            Slots available for learner booking
          </p>
        </CardHeader>
        <CardContent>
          {publishedSlots && publishedSlots.length > 0 ? (
            <div className="space-y-3">
              {publishedSlots.map((slot: AvailabilitySlot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between p-3 border rounded-lg bg-green-50"
                >
                  <div>
                    <p className="font-medium">
                      {new Date(slot?.date).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {slot.startTime} - {slot.endTime}
                     
                    </p>
                    <Badge
                      variant="outline"
                      className="mt-1 bg-green-100 text-green-700 border-green-300"
                    >
                      Published
                    </Badge>
                  </div>
                  <Button size="sm" variant="outline">
                    <EyeOff className="h-4 w-4 mr-2" />
                    Unpublish
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <ExternalLink className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No published slots yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Publish available slots to make them bookable by learners
              </p>
            </div>
          )}
        </CardContent>
      </Card> */}
    </div>
  );

  const renderSettingsTab = () => {
    const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean | undefined>(
      true,
    );
    const [isSaving, setIsSaving] = useState(false);
    const [settings, setSettings] = useState({
      maxBookingAdvance: calendarSettings?.maxBookingAdvance || 30,
      startTime: calendarSettings?.startTime || "09:00",
      endTime: calendarSettings?.endTime || "17:00",
      slotDuration: calendarSettings?.slotDuration || 30,
    });

    useEffect(() => {
      if (settingsLoading || !calendarSettings) {
        return;
      }
      setAutoSyncEnabled(calendarSettings.autoSyncEnabled);
      setSettings({
        maxBookingAdvance: calendarSettings?.maxBookingAdvance || 30,
        startTime: calendarSettings?.startTime || "",
        endTime: calendarSettings?.endTime || "",
        slotDuration: calendarSettings?.slotDuration || 30,
      });
    }, [calendarSettings, settingsLoading]);
    const handleChange =
      (field: keyof typeof settings) =>
      (e: React.ChangeEvent<HTMLInputElement>) => {
        setSettings((prev) => ({
          ...prev,
          [field]: parseInt(e.target.value) || 0,
        }));
      };

    const handleSave = async () => {
      setIsSaving(true);
      const res = await updateSettingsMutation.mutate(settings);
      res && console.log("res ", res);
      setIsSaving(false);
    };

    console.log("settings ", settings);
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Calendar Sync Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {settingsLoading ? (
              <div className="flex justify-center items-center mt-4">
                <LoadingSpinner />
              </div>
            ) : calendarSettings ? (
              <>
                {/* <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="autoSync">Auto Sync</Label>
                    <p className="text-sm text-muted-foreground">
                      Automatically sync calendar and detect available slots
                    </p>
                  </div>
                  <Switch
                    id="autoSync"
                    checked={autoSyncEnabled}
                    onCheckedChange={(checked) => {
                      setAutoSyncEnabled(checked);
                      updateSettingsMutation.mutate({
                        autoSyncEnabled: checked,
                      });
                    }}
                  />
                </div> */}
                {/* <div>
                  <h3>Daily Working Hours</h3>
                </div> */}
                {/* <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="bufferBefore">
                      Buffer Before (minutes)
                    </Label>
                    <Input
                      id="bufferBefore"
                      type="number"
                      value={settings.bufferBefore}
                      onChange={handleChange("bufferBefore")}
                    />
                  </div>
                  <div>
                    <Label htmlFor="bufferAfter">Buffer After (minutes)</Label>
                    <Input
                      id="bufferAfter"
                      type="number"
                      value={settings.bufferAfter}
                      onChange={handleChange("bufferAfter")}
                    />
                  </div>
                </div> */}
                <div className="grid grid-cols-2 gap-4">
                  <div className=" ">
                    <Label htmlFor="start-time">Daily Start Time</Label>
                    <Select
                      value={settings.startTime}
                      onValueChange={(value) => {
                        setSettings((prev) => ({
                          ...prev,
                          startTime: value,
                        }));
                      }}
                    >
                      <SelectTrigger id="start-time">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 24 }).map((_, hour) => (
                          <React.Fragment key={hour}>
                            <SelectItem
                              value={`${hour.toString().padStart(2, "0")}:00`}
                            >
                              {hour.toString().padStart(2, "0")}:00
                            </SelectItem>
                            <SelectItem
                              value={`${hour.toString().padStart(2, "0")}:30`}
                            >
                              {hour.toString().padStart(2, "0")}:30
                            </SelectItem>
                          </React.Fragment>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className=" ">
                    <Label htmlFor="end-time">Daily End Time</Label>
                    <Select
                      value={settings.endTime}
                      onValueChange={(value) => {
                        setSettings((prev) => ({
                          ...prev,
                          endTime: value,
                        }));
                      }}
                    >
                      <SelectTrigger id="end-time">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 24 }).map((_, hour) => (
                          <React.Fragment key={hour}>
                            <SelectItem
                              value={`${hour.toString().padStart(2, "0")}:00`}
                            >
                              {hour.toString().padStart(2, "0")}:00
                            </SelectItem>
                            <SelectItem
                              value={`${hour.toString().padStart(2, "0")}:30`}
                            >
                              {hour.toString().padStart(2, "0")}:30
                            </SelectItem>
                          </React.Fragment>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <Label htmlFor="slotDuration">
                      Duration of each slot (minutes)
                    </Label>
                    <Input
                      id="slotDuration"
                      type="number"
                      value={settings.slotDuration}
                      onChange={handleChange("slotDuration")}
                    />
                  </div>
                  <div>
                    <Label htmlFor="maxBookingAdvance">
                      Days of slots to sync
                    </Label>
                    <Input
                      id="maxBookingAdvance"
                      type="number"
                      value={settings.maxBookingAdvance}
                      onChange={handleChange("maxBookingAdvance")}
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <Button
                    disabled={updateSettingsMutation.isPending}
                    onClick={handleSave}
                  >
                    Save
                    {updateSettingsMutation.isPending && (
                      <LoadingSpinner className="" size="sm" />
                    )}
                  </Button>
                </div>
              </>
            ) : null}
          </CardContent>
        </Card>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold">Calendar Integration</h2>
        {/* {connectedAccounts && connectedAccounts.length === 0 && (
          <div className="flex gap-2">
            <Button onClick={() => connectCalendar("google")} size="sm" variant="outline">
              Connect Google Calendar
            </Button>
            <Button
              onClick={() => connectCalendar("microsoft")}
              variant="outline"
              size="sm"
            >
              Connect Microsoft Calendar
            </Button>
          </div>
        )} */}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className={`grid grid-cols-${isEditable ? 3 : 1}`}>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          {isEditable && (
            <>
              <TabsTrigger value="slots">Manage Slots</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </>
          )}
        </TabsList>

        <TabsContent value="overview">{renderOverviewTab()}</TabsContent>

        <TabsContent value="slots">{renderSlotsTab()}</TabsContent>
        <TabsContent value="settings">{renderSettingsTab()}</TabsContent>
      </Tabs>
    </div>
  );
}

const ConnectedAccount = ({ account, isEditable }) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [connectionError,setConnectionError] = useState('')
  
  const disconnectCalendarMutation = useMutation({
    mutationFn: async (provider: "google" | "microsoft") => {
      const response = await fetch(
        `/api/calendar-auth/${provider}/disconnect`,
        {
          method: "DELETE",
        },
      );

      const data = await response.json();

      if (!data.success) {
        throw new Error("Failed to disconnect calendar");
      }

      return data;
    },
    onSuccess: (_, provider) => {
      toast({
        title: `${provider} calendar disconnected`,
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/calendar-auth/connected"],
      });
    },
    onError: (error: Error) => {
      console.log("failed to disconnect calendar ", error);
      toast({
        title: "Error disconnecting calendar",
        description: error?.message || "",
        variant: "destructive",
      });
    },
  });

  const refreshAccountMutation = useMutation({
    mutationFn: async (provider: "google" | "microsoft") => {
      const response = await fetch(`/api/calendar-auth/${provider}/refresh`, {
        method: "POST",
      });
      const data = await response.json();
      if (!data.success) {
        // console.log("refresh account ", data);
        throw new Error(data?.message || provider+" Refresh failed");
      }

      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ["/api/calendar-auth/connected"],
      });
    },
    onError: (error: Error) => {
      console.log("failed to refresh account ", error);
      const title = error.message?.toLowerCase()?.includes("refresh token")
        ? "Please disconnect and connect again"
        : "Failed to refresh";

      setConnectionError(title)
      toast({
        title: title,
        description: error?.message || "Please disconnect and connect again",
        variant: "destructive",
      });
    },
  });
  useEffect(() => {
    if (account&&isEditable) {
      try {
        if (account?.isExpired) {
          refreshAccountMutation.mutate(account.provider);
        }
      } catch (e) {
        console.log("error refreshing account", e);
      }
    }
  }, [account,isEditable]);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between p-3 border rounded-lg">
        <div className="flex items-center gap-3">
          <Badge
            variant={account.provider === "google" ? "default" : "secondary"}
          >
            {account.provider === "google" ? "Google" : "Microsoft"}
          </Badge>
          <div>
            <p className="font-medium">{account.email}</p>
            <p className="text-sm text-muted-foreground">Connected </p>
          </div>
        </div>
        <div>
          {isEditable && (
            <div className="flex items-center gap-2">
              {account.isExpired ? (
                <div className="flex items-center gap-2">
                  <Badge variant="destructive">Expired</Badge>
                  <Button
                    onClick={() =>
                      refreshAccountMutation.mutate(account.provider)
                    }
                    disabled={refreshAccountMutation.isPending}
                    size="sm"
                    variant="outline"
                  >
                    Refresh
                    <RefreshCw
                      className={` ${refreshAccountMutation.isPending ? "animate-spin" : ""}`}
                    />
                  </Button>
                </div>
              ) : (
                <Badge
                  variant="outline"
                  className="text-green-600 border-green-600"
                >
                  <Check className="h-3 w-3 mr-1" />
                  Connected
                </Badge>
              )}

              <div>
                <Button
                  onClick={() =>
                    disconnectCalendarMutation.mutate(account.provider)
                  }
                  disabled={disconnectCalendarMutation.isPending}
                  variant="outline"
                  size="sm"
                >
                  Disconnect
                  {disconnectCalendarMutation.isPending && (
                    <LoadingSpinner className="ml-2" />
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default CalendarIntegration;
