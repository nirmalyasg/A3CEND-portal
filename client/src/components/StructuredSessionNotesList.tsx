import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from "@/components/ui/collapsible";
import { Loader2, ChevronDown, ChevronUp, Calendar, ExternalLink } from "lucide-react";

interface StructuredSessionNote {
  id: number;
  sessionId: number;
  authorId: number;
  content: string;
  noteType: string;
  progressStage: number;
  timestamp: string;
  isPrivate: boolean;
  sessionStructure: {
    stageLabel: string;
    stageNumber: number;
    sessionCount: number;
    feedback?: string;
    goals?: string;
    previousGoalProgress?: string;
    newGoal?: string;
    actionPlan?: string;
    projectReview?: string;
    actionStartDate?: string;
    actionEndDate?: string;
    resourceLink?: string;
    customFields?: Record<string, any>;
  };
  author?: {
    id: number;
    displayName: string;
    profileImage?: string;
  };
}

interface StageInfo {
  label: string;
  description: string;
  requiredFields: string[];
}

interface StructuredSessionNotesListProps {
  sessionId: number;
}

// Utility function to get initials from a name
const getInitials = (name: string): string => {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();
};

export default function StructuredSessionNotesList({ sessionId }: StructuredSessionNotesListProps) {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  
  // Fetch structured notes for the session
  const { 
    data: structuredNotesData, 
    isLoading, 
    error 
  } = useQuery<{
    success: boolean;
    data: {
      [key: number]: StructuredSessionNote[];
      stageInfo: Record<string, StageInfo>;
    };
  }>({
    queryKey: [`/api/coaching-sessions/${sessionId}/structured-notes`],
    enabled: !!sessionId,
  });
  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  
  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <p className="text-destructive font-medium mb-2">Failed to load structured notes</p>
          <p className="text-muted-foreground text-sm">{(error as Error).message}</p>
        </CardContent>
      </Card>
    );
  }
  
  // If no structured notes data or the data is empty
  const hasStructuredNotes = structuredNotesData?.data && 
    Object.entries(structuredNotesData.data)
      .filter(([key]) => key !== 'stageInfo' && !isNaN(Number(key)))
      .some(([_, notes]) => Array.isArray(notes) && notes.length > 0);
  
  if (!hasStructuredNotes) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <p className="font-medium mb-2">No structured notes found</p>
          <p className="text-muted-foreground text-sm">There are no structured progress notes for this session yet.</p>
        </CardContent>
      </Card>
    );
  }
  
  // Helper function to handle expand/collapse sections
  const toggleSection = (sectionId: string) => {
    if (expandedSection === sectionId) {
      setExpandedSection(null);
    } else {
      setExpandedSection(sectionId);
    }
  };
  
  // Function to render a section of the structured note
  const renderSection = (title: string, content?: string, required: boolean = false) => {
    if (!content && !required) return null;
    
    const sectionId = `${title.toLowerCase().replace(/\s+/g, '-')}`;
    const isExpanded = expandedSection === sectionId;
    
    return (
      <div className="mb-3">
        <Collapsible open={isExpanded}>
          <CollapsibleTrigger asChild>
            <Button 
              variant="ghost" 
              className="flex w-full justify-between p-2 text-left font-medium"
              onClick={() => toggleSection(sectionId)}
            >
              <span>{title}</span>
              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="p-3 pt-1">
            {content ? (
              <div className="whitespace-pre-wrap text-sm">{content}</div>
            ) : (
              <div className="text-sm text-muted-foreground italic">No content provided</div>
            )}
          </CollapsibleContent>
        </Collapsible>
        <Separator />
      </div>
    );
  };
  
  return (
    <Tabs defaultValue="1" className="w-full">
      <TabsList className="grid grid-cols-5 mb-4">
        <TabsTrigger value="1" disabled={!structuredNotesData?.data[1]?.length}>Stage 1</TabsTrigger>
        <TabsTrigger value="2" disabled={!structuredNotesData?.data[2]?.length}>Stage 2</TabsTrigger>
        <TabsTrigger value="3" disabled={!structuredNotesData?.data[3]?.length}>Stage 3</TabsTrigger>
        <TabsTrigger value="4" disabled={!structuredNotesData?.data[4]?.length}>Stage 4</TabsTrigger>
        <TabsTrigger value="5" disabled={!structuredNotesData?.data[5]?.length}>Stage 5</TabsTrigger>
      </TabsList>
      
      {/* Render each stage content */}
      {Object.entries(structuredNotesData?.data || {})
        .filter(([key]) => !isNaN(Number(key)))
        .map(([stage, notes]) => {
          if (!notes || notes.length === 0) return null;
          
          const stageNum = Number(stage);
          // Ensure notes is an array and has elements before accessing
          const stageNote = Array.isArray(notes) && notes.length > 0 ? notes[0] : null; // Take the first (and usually only) note for this stage
          
          // Skip if no valid note
          if (!stageNote) return null;
          
          return (
            <TabsContent key={stage} value={stage} className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Stage {stage}: {stageNote.sessionStructure?.stageLabel || 'Progress Note'}</CardTitle>
                      <CardDescription>
                        {stageNote.sessionStructure?.sessionCount ? `Session ${stageNote.sessionStructure.sessionCount} of 5` : ''}
                      </CardDescription>
                    </div>
                    <Badge variant="outline">
                      {format(new Date(stageNote.timestamp), 'MMM d, yyyy')}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="mb-4 flex items-center">
                    <Avatar className="h-8 w-8 mr-2">
                      <AvatarImage 
                        src={stageNote.author?.profileImage} 
                        alt={stageNote.author?.displayName || 'Coach'} 
                      />
                      <AvatarFallback>
                        {getInitials(stageNote.author?.displayName || 'Coach')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-medium">{stageNote.author?.displayName || 'Coach'}</div>
                      <div className="text-xs text-muted-foreground">
                        {format(new Date(stageNote.timestamp), 'MMM d, yyyy h:mm a')}
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    {/* Render appropriate sections based on stage */}
                    {stageNum === 1 && (
                      <>
                        {renderSection('Feedback', stageNote.sessionStructure?.feedback, true)}
                        {renderSection('Goals', stageNote.sessionStructure?.goals, true)}
                      </>
                    )}
                    
                    {(stageNum === 3 || stageNum === 4 || stageNum === 5) && (
                      renderSection('Progress on Previous Goal', stageNote.sessionStructure?.previousGoalProgress, true)
                    )}
                    
                    {stageNum >= 2 && (
                      <>
                        {renderSection('New Goal', stageNote.sessionStructure?.newGoal, true)}
                        {renderSection('Action Plan', stageNote.sessionStructure?.actionPlan, true)}
                        
                        {/* Show action dates and resource link if they exist */}
                        {(stageNote.sessionStructure?.actionStartDate || 
                          stageNote.sessionStructure?.actionEndDate || 
                          stageNote.sessionStructure?.resourceLink) && (
                          <div className="mt-4 p-3 bg-muted/30 rounded-md">
                            <h4 className="text-sm font-medium mb-2">Action Item Details</h4>
                            
                            {/* Action Dates */}
                            {(stageNote.sessionStructure?.actionStartDate || stageNote.sessionStructure?.actionEndDate) && (
                              <div className="flex flex-col mb-2">
                                <div className="flex items-center gap-2 text-xs">
                                  <Calendar className="h-3.5 w-3.5 text-primary" />
                                  <span className="font-medium">Timeline:</span>
                                </div>
                                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 ml-5 text-xs">
                                  {stageNote.sessionStructure?.actionStartDate && (
                                    <div>
                                      <span className="text-muted-foreground">Start:</span> {' '}
                                      {format(new Date(stageNote.sessionStructure.actionStartDate), 'MMM d, yyyy')}
                                    </div>
                                  )}
                                  {stageNote.sessionStructure?.actionEndDate && (
                                    <div>
                                      <span className="text-muted-foreground">End:</span> {' '}
                                      {format(new Date(stageNote.sessionStructure.actionEndDate), 'MMM d, yyyy')}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                            
                            {/* Resource Link */}
                            {stageNote.sessionStructure?.resourceLink && (
                              <div className="flex flex-col">
                                <div className="flex items-center gap-2 text-xs">
                                  <ExternalLink className="h-3.5 w-3.5 text-primary" />
                                  <span className="font-medium">Resource:</span>
                                </div>
                                <div className="mt-1 ml-5 text-xs">
                                  <a 
                                    href={stageNote.sessionStructure.resourceLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary hover:underline break-all"
                                  >
                                    {stageNote.sessionStructure.resourceLink}
                                  </a>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}
                    
                    {stageNum === 5 && (
                      renderSection('Project Review', stageNote.sessionStructure?.projectReview, true)
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          );
        })}
    </Tabs>
  );
}