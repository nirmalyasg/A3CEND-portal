import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format, addDays, addWeeks, parseISO, differenceInDays, differenceInWeeks } from "date-fns";
import { CalendarIcon, Clock, Target, AlertCircle, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface Timeline {
  startDate?: string; // ISO date string
  endDate?: string; // ISO date string
  estimatedWeeks?: number;
  flexibleSchedule: boolean;
  paceSettings: {
    type: "self_paced" | "instructor_led" | "hybrid";
    hoursPerWeek?: number;
    deadlinesEnforced: boolean;
  };
}

interface TimelineManagerProps {
  timeline?: Timeline;
  onTimelineChange: (timeline: Timeline) => void;
  estimatedDuration?: number; // Total duration from phases
  disabled?: boolean;
}

export function TimelineManager({ 
  timeline, 
  onTimelineChange, 
  estimatedDuration = 0,
  disabled = false 
}: TimelineManagerProps) {
  const [startDate, setStartDate] = useState<Date | undefined>(
    timeline?.startDate ? parseISO(timeline.startDate) : undefined
  );
  const [endDate, setEndDate] = useState<Date | undefined>(
    timeline?.endDate ? parseISO(timeline.endDate) : undefined
  );

  // Create a timeline with safe defaults
  const currentTimeline: Timeline = {
    flexibleSchedule: true,
    ...timeline,
    paceSettings: {
      type: "self_paced",
      deadlinesEnforced: false,
      ...timeline?.paceSettings,
    },
  };

  const handleStartDateChange = (date: Date | undefined) => {
    setStartDate(date);
    if (date) {
      let newEndDate = endDate;
      
      // Auto-calculate end date based on estimated duration
      if (estimatedDuration > 0 && !endDate) {
        newEndDate = addDays(date, estimatedDuration);
        setEndDate(newEndDate);
      }

      const updatedTimeline: Timeline = {
        ...currentTimeline,
        startDate: date.toISOString(),
        endDate: newEndDate?.toISOString(),
        estimatedWeeks: newEndDate ? Math.ceil(differenceInDays(newEndDate, date) / 7) : undefined,
      };
      onTimelineChange(updatedTimeline);
    }
  };

  const handleEndDateChange = (date: Date | undefined) => {
    setEndDate(date);
    if (date && startDate) {
      const updatedTimeline: Timeline = {
        ...currentTimeline,
        endDate: date.toISOString(),
        estimatedWeeks: Math.ceil(differenceInDays(date, startDate) / 7),
      };
      onTimelineChange(updatedTimeline);
    }
  };

  const handlePaceTypeChange = (type: "self_paced" | "instructor_led" | "hybrid") => {
    const updatedTimeline: Timeline = {
      ...currentTimeline,
      paceSettings: {
        ...currentTimeline.paceSettings,
        type,
      },
    };
    onTimelineChange(updatedTimeline);
  };

  const handleHoursPerWeekChange = (hours: number) => {
    const updatedTimeline: Timeline = {
      ...currentTimeline,
      paceSettings: {
        ...currentTimeline.paceSettings,
        hoursPerWeek: hours,
      },
    };
    onTimelineChange(updatedTimeline);
  };

  const handleFlexibleScheduleChange = (flexible: boolean) => {
    const updatedTimeline: Timeline = {
      ...currentTimeline,
      flexibleSchedule: flexible,
    };
    onTimelineChange(updatedTimeline);
  };

  const handleDeadlinesEnforcedChange = (enforced: boolean) => {
    const updatedTimeline: Timeline = {
      ...currentTimeline,
      paceSettings: {
        ...currentTimeline.paceSettings,
        deadlinesEnforced: enforced,
      },
    };
    onTimelineChange(updatedTimeline);
  };

  const calculateRecommendedDuration = () => {
    if (estimatedDuration > 0) {
      const weeks = Math.ceil(estimatedDuration / 7);
      return {
        days: estimatedDuration,
        weeks: weeks,
        recommendedHoursPerWeek: Math.ceil((estimatedDuration * 2) / weeks), // Assuming 2 hours per day
      };
    }
    return null;
  };

  const recommended = calculateRecommendedDuration();
  const actualWeeks = startDate && endDate ? differenceInWeeks(endDate, startDate) + 1 : null;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Timeline & Scheduling</h3>
        <p className="text-sm text-muted-foreground">
          Set up the timeline and pacing for your learning plan
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Timeline Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <CalendarIcon className="w-5 h-5" />
              <span>Timeline</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !startDate && "text-muted-foreground"
                      )}
                      disabled={disabled}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {startDate ? format(startDate, "MMM dd, yyyy") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={startDate}
                      onSelect={handleStartDateChange}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>End Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !endDate && "text-muted-foreground"
                      )}
                      disabled={disabled}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {endDate ? format(endDate, "MMM dd, yyyy") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={endDate}
                      onSelect={handleEndDateChange}
                      initialFocus
                      disabled={(date) => startDate ? date < startDate : false}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {startDate && endDate && (
              <div className="p-3 bg-muted rounded-lg">
                <div className="flex items-center justify-between text-sm">
                  <span>Duration:</span>
                  <Badge variant="outline">
                    {differenceInDays(endDate, startDate)} days ({actualWeeks} weeks)
                  </Badge>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">Flexible Schedule</Label>
                <p className="text-sm text-muted-foreground">
                  Allow learners to progress at their own pace
                </p>
              </div>
              <Switch
                checked={currentTimeline.flexibleSchedule}
                onCheckedChange={handleFlexibleScheduleChange}
                disabled={disabled}
              />
            </div>
          </CardContent>
        </Card>

        {/* Pacing Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <TrendingUp className="w-5 h-5" />
              <span>Pacing</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Learning Pace</Label>
              <Select
                value={currentTimeline.paceSettings.type}
                onValueChange={handlePaceTypeChange}
                disabled={disabled}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select pace type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="self_paced">Self-Paced</SelectItem>
                  <SelectItem value="instructor_led">Instructor-Led</SelectItem>
                  <SelectItem value="hybrid">Hybrid</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {currentTimeline.paceSettings.type === "self_paced" && "Learners control their own progress"}
                {currentTimeline.paceSettings.type === "instructor_led" && "Fixed schedule with instructor guidance"}
                {currentTimeline.paceSettings.type === "hybrid" && "Combination of self-paced and scheduled elements"}
              </p>
            </div>

            <div className="space-y-2">
              <Label>Recommended Hours per Week</Label>
              <Input
                type="number"
                placeholder="8"
                value={currentTimeline.paceSettings.hoursPerWeek || ""}
                onChange={(e) => handleHoursPerWeekChange(parseInt(e.target.value) || 0)}
                disabled={disabled}
              />
              {recommended && (
                <p className="text-xs text-muted-foreground">
                  Recommended: {recommended.recommendedHoursPerWeek} hours/week
                </p>
              )}
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">Enforce Deadlines</Label>
                <p className="text-sm text-muted-foreground">
                  Require components to be completed by specific dates
                </p>
              </div>
              <Switch
                checked={currentTimeline.paceSettings.deadlinesEnforced}
                onCheckedChange={handleDeadlinesEnforcedChange}
                disabled={disabled}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recommendations */}
      {recommended && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-blue-700">
              <Target className="w-5 h-5" />
              <span>Recommendations</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-blue-600">
              Based on {recommended.days} days of estimated content:
            </p>
            <ul className="space-y-1 text-blue-600">
              <li>• Recommended duration: {recommended.weeks} weeks</li>
              <li>• Suggested commitment: {recommended.recommendedHoursPerWeek} hours/week</li>
              {actualWeeks && actualWeeks < recommended.weeks && (
                <li className="flex items-center space-x-1 text-orange-600">
                  <AlertCircle className="w-3 h-3" />
                  <span>Current timeline may be too aggressive for the content volume</span>
                </li>
              )}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}