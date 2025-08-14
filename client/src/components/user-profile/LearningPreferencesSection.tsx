import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
// Textarea not needed for this component
import { Badge } from "@/components/ui/badge";
import { 
  Settings, 
  Brain, 
  Clock, 
  Target, 
  BookOpen, 
  Save, 
  Sparkles,
  Plus,
  X 
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface LearningPreferences {
  learningStyle?: "visual" | "auditory" | "kinesthetic" | "reading" | "mixed";
  preferredPace?: "self-paced" | "structured" | "intensive" | "mixed";
  careerGoals?: string[];
  learningTime?: "morning" | "afternoon" | "evening" | "flexible";
  contentFormat?: ("video" | "text" | "interactive" | "audio")[];
  difficultyPreference?: "beginner" | "intermediate" | "advanced" | "adaptive";
}

interface LearningPreferencesSectionProps {
  userId: number;
  currentPreferences?: LearningPreferences;
}

export function LearningPreferencesSection({ 
  userId, 
  currentPreferences = {} 
}: LearningPreferencesSectionProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [preferences, setPreferences] = useState<LearningPreferences>(currentPreferences);
  const [newCareerGoal, setNewCareerGoal] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updatePreferencesMutation = useMutation({
    mutationFn: async (updatedPreferences: LearningPreferences) => {
      return apiRequest("/api/users/preferences", {
        method: "PATCH",
        body: JSON.stringify({
          preferences: {
            ...currentPreferences,
            ...updatedPreferences
          }
        })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/personalized-learning"] });
      setIsEditing(false);
      toast({
        title: "Preferences Updated",
        description: "Your learning preferences have been saved successfully."
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Unable to save your preferences. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleSave = () => {
    updatePreferencesMutation.mutate(preferences);
  };

  const handleCancel = () => {
    setPreferences(currentPreferences);
    setIsEditing(false);
  };

  const addCareerGoal = () => {
    if (newCareerGoal.trim()) {
      setPreferences(prev => ({
        ...prev,
        careerGoals: [...(prev.careerGoals || []), newCareerGoal.trim()]
      }));
      setNewCareerGoal("");
    }
  };

  const removeCareerGoal = (index: number) => {
    setPreferences(prev => ({
      ...prev,
      careerGoals: prev.careerGoals?.filter((_, i) => i !== index)
    }));
  };

  const toggleContentFormat = (format: string) => {
    setPreferences(prev => {
      const currentFormats = prev.contentFormat || [];
      const newFormats = currentFormats.includes(format as any)
        ? currentFormats.filter(f => f !== format)
        : [...currentFormats, format as any];
      return { ...prev, contentFormat: newFormats };
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Brain className="h-5 w-5 text-primary" />
            <CardTitle>Learning Preferences</CardTitle>
          </div>
          <div className="flex items-center space-x-2">
            <Sparkles className="h-4 w-4 text-yellow-500" />
            <span className="text-xs text-muted-foreground">AI-Powered Personalization</span>
          </div>
        </div>
        <CardDescription>
          Customize your learning experience to get AI-powered personalized recommendations
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {!isEditing ? (
          <div className="space-y-4">
            {/* Display current preferences */}
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Learning Style</Label>
                <p className="text-sm mt-1">
                  {preferences.learningStyle ? 
                    preferences.learningStyle.charAt(0).toUpperCase() + preferences.learningStyle.slice(1) 
                    : "Not specified"}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Preferred Pace</Label>
                <p className="text-sm mt-1">
                  {preferences.preferredPace ? 
                    preferences.preferredPace.split("-").map(word => 
                      word.charAt(0).toUpperCase() + word.slice(1)
                    ).join(" ")
                    : "Not specified"}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Learning Time</Label>
                <p className="text-sm mt-1">
                  {preferences.learningTime ? 
                    preferences.learningTime.charAt(0).toUpperCase() + preferences.learningTime.slice(1)
                    : "Not specified"}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Difficulty Level</Label>
                <p className="text-sm mt-1">
                  {preferences.difficultyPreference ? 
                    preferences.difficultyPreference.charAt(0).toUpperCase() + preferences.difficultyPreference.slice(1)
                    : "Not specified"}
                </p>
              </div>
            </div>

            {preferences.contentFormat && preferences.contentFormat.length > 0 && (
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Preferred Content Formats</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {preferences.contentFormat.map((format) => (
                    <Badge key={format} variant="secondary">
                      {format.charAt(0).toUpperCase() + format.slice(1)}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {preferences.careerGoals && preferences.careerGoals.length > 0 && (
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Career Goals</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {preferences.careerGoals.map((goal, index) => (
                    <Badge key={index} variant="outline" className="border-primary/20">
                      <Target className="h-3 w-3 mr-1" />
                      {goal}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <Button onClick={() => setIsEditing(true)} variant="outline">
              <Settings className="h-4 w-4 mr-2" />
              Update Preferences
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Editing form */}
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="learningStyle">Learning Style</Label>
                <Select
                  value={preferences.learningStyle || ""}
                  onValueChange={(value) => setPreferences(prev => ({ ...prev, learningStyle: value as any }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select your learning style" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="visual">Visual (diagrams, charts)</SelectItem>
                    <SelectItem value="auditory">Auditory (lectures, discussions)</SelectItem>
                    <SelectItem value="kinesthetic">Kinesthetic (hands-on, practice)</SelectItem>
                    <SelectItem value="reading">Reading/Writing (text-based)</SelectItem>
                    <SelectItem value="mixed">Mixed (combination of styles)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="preferredPace">Preferred Learning Pace</Label>
                <Select
                  value={preferences.preferredPace || ""}
                  onValueChange={(value) => setPreferences(prev => ({ ...prev, preferredPace: value as any }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select your preferred pace" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="self-paced">Self-paced</SelectItem>
                    <SelectItem value="structured">Structured schedule</SelectItem>
                    <SelectItem value="intensive">Intensive/Fast-track</SelectItem>
                    <SelectItem value="mixed">Flexible/Mixed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="learningTime">Preferred Learning Time</Label>
                <Select
                  value={preferences.learningTime || ""}
                  onValueChange={(value) => setPreferences(prev => ({ ...prev, learningTime: value as any }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select your preferred time" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="morning">Morning</SelectItem>
                    <SelectItem value="afternoon">Afternoon</SelectItem>
                    <SelectItem value="evening">Evening</SelectItem>
                    <SelectItem value="flexible">Flexible</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="difficultyPreference">Difficulty Preference</Label>
                <Select
                  value={preferences.difficultyPreference || ""}
                  onValueChange={(value) => setPreferences(prev => ({ ...prev, difficultyPreference: value as any }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select difficulty level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                    <SelectItem value="adaptive">Adaptive (AI-selected)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label>Preferred Content Formats</Label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {["video", "text", "interactive", "audio"].map((format) => (
                  <div key={format} className="flex items-center space-x-2">
                    <Checkbox
                      id={format}
                      checked={preferences.contentFormat?.includes(format as any) || false}
                      onCheckedChange={() => toggleContentFormat(format)}
                    />
                    <Label htmlFor={format} className="text-sm">
                      {format.charAt(0).toUpperCase() + format.slice(1)}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label>Career Goals</Label>
              <div className="space-y-2 mt-2">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={newCareerGoal}
                    onChange={(e) => setNewCareerGoal(e.target.value)}
                    placeholder="Add a career goal..."
                    className="flex-1 px-3 py-2 border border-input bg-background text-sm rounded-md"
                    onKeyPress={(e) => e.key === 'Enter' && addCareerGoal()}
                  />
                  <Button size="sm" onClick={addCareerGoal}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {preferences.careerGoals && preferences.careerGoals.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {preferences.careerGoals.map((goal, index) => (
                      <Badge key={index} variant="secondary" className="pr-1">
                        {goal}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-4 w-4 p-0 ml-1"
                          onClick={() => removeCareerGoal(index)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex space-x-2">
              <Button 
                onClick={handleSave} 
                disabled={updatePreferencesMutation.isPending}
              >
                <Save className="h-4 w-4 mr-2" />
                {updatePreferencesMutation.isPending ? "Saving..." : "Save Preferences"}
              </Button>
              <Button variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}