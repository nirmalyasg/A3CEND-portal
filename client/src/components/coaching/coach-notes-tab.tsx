import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { format, addDays, isBefore, isAfter } from "date-fns";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Calendar, 
  CheckCircle, 
  Clock, 
  Search,
  FileEdit,
  LinkIcon,
  ExternalLink,
  User,
  Video
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

// Helper function to determine if a date is within 7 days
const isDateSoon = (date: Date): boolean => {
  const today = new Date();
  const nextWeek = addDays(today, 7);
  return isAfter(date, today) && isBefore(date, nextWeek);
};

// Helper function to get initials from a name
const getInitials = (name: string): string => {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();
};

// Type definitions
interface SessionNote {
  id: number;
  sessionId: number;
  authorId: number;
  content: string;
  noteType?: 'note' | 'key_point' | 'action_item';
  timestamp: string;
  isPrivate: boolean;
  isAction?: boolean;
  actionDueDate?: string;
  actionCompleted?: boolean;
  resourceLink?: string;
  actionAssignee?: string;
  author?: {
    id: number;
    displayName: string;
    profileImage?: string;
  };
  session?: {
    id: number;
    topic?: string;
    scheduledAt: string;
  };
  learner?: {
    id: number;
    name: string;
    email?: string;
    profileImage?: string;
  };
}

interface CoachLearnerAssignment {
  id: number;
  coachId: number;
  learnerId: number;
  assignedById: number;
  status: string;
  notes?: string;
  assignedAt: string;
  updatedAt: string;
  learner?: {
    id: number;
    username?: string;
    displayName?: string;
    email?: string;
    profileImage?: string;
  };
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

type LearnerInfo = { 
  id: number;
  name: string;
  email?: string;
  profileImage?: string;
};

interface CoachNotesTabProps {
  sessionNotes: SessionNote[] | null;
  assignedLearners: (CoachLearnerAssignment & { learner?: any })[] | null;
  sessionToLearner: Record<string, LearnerInfo>;
  notesLoading: boolean;
  learnersLoading: boolean;
}

export default function CoachNotesTab({
  sessionNotes,
  assignedLearners,
  sessionToLearner,
  notesLoading,
  learnersLoading
}: CoachNotesTabProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // States
  const [activeTab, setActiveTab] = useState("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLearner, setSelectedLearner] = useState("all");
  
  // Create notes mapping by learner
  const [notesMapping, setNotesMapping] = useState<Record<string, SessionNote[]>>({});
  
  useEffect(() => {
    if (sessionNotes && sessionNotes.length > 0 && assignedLearners) {
      console.log("Creating notes mapping - session notes count:", sessionNotes.length);
      console.log("Creating notes mapping - assigned learners count:", assignedLearners.length);
      
      const mapping: Record<string, SessionNote[]> = {};
      const learnerMap: Record<number, string> = {};
      
      // First create a map of learnerId -> learner name
      assignedLearners.forEach(assignment => {
        if (assignment.learner) {
          learnerMap[assignment.learnerId] = assignment.learner.displayName || 'Unknown Learner';
        }
      });
      
      // Then organize notes by learner
      sessionNotes.forEach(note => {
        // Find which learner this note belongs to
        let learnerId: number | null = null;
        
        // If the note has a direct learner reference
        if (note.learner && note.learner.id) {
          learnerId = note.learner.id;
        } 
        // Otherwise try to find the learner through the session mapping
        else if (note.session && note.session.id && sessionToLearner[note.session.id]) {
          learnerId = sessionToLearner[note.session.id].id;
        }
        
        if (learnerId) {
          const learnerName = learnerMap[learnerId] || 'Learner Unknown';
          if (!mapping[learnerName]) {
            mapping[learnerName] = [];
          }
          mapping[learnerName].push(note);
        } else {
          // If we can't match to a specific learner, put in Unknown category
          if (!mapping['Learner Unknown']) {
            mapping['Learner Unknown'] = [];
          }
          mapping['Learner Unknown'].push(note);
        }
      });
      
      setNotesMapping(mapping);
    }
  }, [sessionNotes, assignedLearners, sessionToLearner]);
  
  // Mutation for toggling action completion
  const toggleActionCompleteMutation = useMutation({
    mutationFn: async ({ noteId, completed }: { noteId: number; completed: boolean }) => {
      const response = await fetch(`/api/notes/${noteId}/toggle-complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ completed }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update action item');
      }
      
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coach/notes'] });
      toast({
        title: "Success",
        description: "Action item updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update action item: ${error.message}`,
        variant: "destructive",
      });
    }
  });
  
  const handleToggleComplete = (noteId: number, completed: boolean) => {
    toggleActionCompleteMutation.mutate({ noteId, completed });
  };
  
  // Filter notes based on selected tab, learner, and search query
  const getFilteredNotes = () => {
    if (!sessionNotes) return {};
    
    // If no mapping has been created yet, return empty object
    if (Object.keys(notesMapping).length === 0) return {};
    
    const filteredMapping: Record<string, SessionNote[]> = {};
    
    // Filter by selected learner first
    Object.keys(notesMapping).forEach(learnerName => {
      if (selectedLearner === 'all' || selectedLearner === learnerName) {
        // Filter by search query
        const filteredNotes = notesMapping[learnerName].filter(note => {
          return note.content.toLowerCase().includes(searchQuery.toLowerCase());
        });
        
        // Filter by pending/completed status
        const statusFilteredNotes = filteredNotes.filter(note => {
          if (activeTab === 'pending') {
            return !note.actionCompleted;
          } else {
            return note.actionCompleted;
          }
        });
        
        if (statusFilteredNotes.length > 0) {
          filteredMapping[learnerName] = statusFilteredNotes;
        }
      }
    });
    
    return filteredMapping;
  };
  
  const filteredNotesMapping = getFilteredNotes();
  
  // Count pending and completed action items for each learner
  const countActions = (learnerName: string) => {
    if (!notesMapping[learnerName]) return { pending: 0, completed: 0, total: 0 };
    
    const pending = notesMapping[learnerName].filter(note => !note.actionCompleted).length;
    const completed = notesMapping[learnerName].filter(note => note.actionCompleted).length;
    
    return {
      pending,
      completed,
      total: pending + completed
    };
  };
  
  // Check if there are any notes to display
  const hasNotesToDisplay = Object.keys(filteredNotesMapping).length > 0;
  
  if (notesLoading || learnersLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-1.5">
        <h2 className="text-2xl font-bold tracking-tight">Notes & Action Items</h2>
        <p className="text-muted-foreground">
          View and manage notes and action items for your coaching sessions
        </p>
      </div>
      
      <div className="bg-white rounded-lg border p-6">
        <Tabs defaultValue="pending" value={activeTab} onValueChange={setActiveTab}>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
            <TabsList>
              <TabsTrigger value="pending">Pending Items</TabsTrigger>
              <TabsTrigger value="completed">Completed Items</TabsTrigger>
            </TabsList>
            
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <Select value={selectedLearner} onValueChange={setSelectedLearner}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="All Learners" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Learners</SelectItem>
                  {assignedLearners && assignedLearners.map(assignment => (
                    assignment.learner && (
                      <SelectItem 
                        key={assignment.learnerId} 
                        value={assignment.learner.displayName || 'Unknown Learner'}
                      >
                        {assignment.learner.displayName || 'Unknown Learner'}
                      </SelectItem>
                    )
                  ))}
                </SelectContent>
              </Select>
              
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search notes..."
                  className="pl-8 w-full sm:w-[200px]"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>
          
          <Separator className="my-4" />
          
          <TabsContent value="pending" className="mt-0">
            {!hasNotesToDisplay ? (
              <div className="text-center py-12">
                <FileEdit className="h-12 w-12 text-muted-foreground/60 mx-auto mb-3" />
                <h3 className="text-lg font-medium mb-1">No pending action items</h3>
                <p className="text-muted-foreground mb-4">
                  {selectedLearner === 'all' 
                    ? 'There are no pending action items for any of your learners' 
                    : `${selectedLearner} has no pending action items`}
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <Accordion type="multiple" className="w-full space-y-4">
                  {Object.keys(filteredNotesMapping).map(learnerName => (
                    <AccordionItem key={learnerName} value={learnerName} className="border rounded-lg">
                      <AccordionTrigger className="px-4 py-2 hover:no-underline">
                        <div className="flex justify-between w-full items-center">
                          <div className="flex items-center">
                            <Avatar className="h-8 w-8 mr-3">
                              <AvatarImage src={undefined} />
                              <AvatarFallback>{getInitials(learnerName)}</AvatarFallback>
                            </Avatar>
                            <span className="font-medium">{learnerName}</span>
                          </div>
                          <div className="flex gap-2 mr-8">
                            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                              {countActions(learnerName).pending} Pending
                            </Badge>
                          </div>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="border-t pt-4">
                        <div className="space-y-4 px-4 pb-2">
                          {/* Pending Soon */}
                          {filteredNotesMapping[learnerName].filter(a => a.actionDueDate && isDateSoon(new Date(a.actionDueDate))).length > 0 && (
                            <>
                              <h3 className="text-md font-medium text-muted-foreground">Due Soon</h3>
                              <div className="space-y-3">
                                {filteredNotesMapping[learnerName]
                                  .filter(a => a.actionDueDate && isDateSoon(new Date(a.actionDueDate)))
                                  .map(action => (
                                    <Card 
                                      key={action.id} 
                                      className="border-l-4 border-l-orange-500 cursor-pointer hover:bg-gray-50 transition-colors"
                                      onClick={() => navigate(`/coaching/actions/${action.id}`)}
                                    >
                                      <CardHeader className="pb-2">
                                        <div className="flex justify-between items-start">
                                          <div className="flex items-center">
                                            <Avatar className="h-8 w-8 mr-2">
                                              <AvatarImage src={action.author?.profileImage || undefined} />
                                              <AvatarFallback>{getInitials(action.author?.displayName || 'User')}</AvatarFallback>
                                            </Avatar>
                                            <div>
                                              <div className="font-medium">{action.author?.displayName || 'User'}</div>
                                              <div className="text-xs text-muted-foreground">
                                                {format(new Date(action.timestamp), 'MMM d, yyyy • h:mm a')}
                                              </div>
                                            </div>
                                          </div>
                                          <div className="flex gap-2">
                                            <Badge variant="outline" className="bg-orange-50 text-orange-600 border-orange-200">
                                              Due Soon
                                            </Badge>
                                          </div>
                                        </div>
                                      </CardHeader>
                                      <CardContent>
                                        <p className="whitespace-pre-wrap">{action.content}</p>
                                        
                                        {/* Date information */}
                                        <div className="mt-3 space-y-1">
                                          {action.actionDueDate && (
                                            <div className="text-sm flex items-center bg-gray-100 text-muted-foreground rounded-md px-2 py-1 w-fit">
                                              <Calendar className="h-4 w-4 mr-1.5" />
                                              Due: {format(new Date(action.actionDueDate), 'MMM d, yyyy')}
                                            </div>
                                          )}
                                          
                                          {/* Resource link */}
                                          {action.resourceLink && (
                                            <div className="text-sm flex items-center text-muted-foreground">
                                              <ExternalLink className="h-4 w-4 mr-1.5" />
                                              <a 
                                                href={action.resourceLink} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="text-primary hover:underline truncate max-w-[300px]"
                                                onClick={(e) => e.stopPropagation()}
                                              >
                                                {action.resourceLink}
                                              </a>
                                            </div>
                                          )}
                                        </div>
                                      </CardContent>
                                      <CardFooter className="pt-0 pb-3 flex justify-end">
                                        <div className="flex items-center gap-2">
                                          <Button 
                                            size="sm"
                                            variant="outline" 
                                            className="bg-green-50 hover:bg-green-100 border-green-200 text-green-700"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleToggleComplete(action.id, !action.actionCompleted);
                                            }}
                                            disabled={toggleActionCompleteMutation.isPending}
                                          >
                                            <CheckCircle className="h-4 w-4 mr-1" />
                                            Mark Complete
                                          </Button>
                                        </div>
                                      </CardFooter>
                                    </Card>
                                  ))}
                              </div>
                            </>
                          )}
                          
                          {/* Upcoming/Regular */}
                          {filteredNotesMapping[learnerName].filter(a => !a.actionDueDate || !isDateSoon(new Date(a.actionDueDate))).length > 0 && (
                            <>
                              <h3 className="text-md font-medium text-muted-foreground mt-4">Upcoming</h3>
                              <div className="space-y-3">
                                {filteredNotesMapping[learnerName]
                                  .filter(a => !a.actionDueDate || !isDateSoon(new Date(a.actionDueDate)))
                                  .map(action => (
                                    <Card 
                                      key={action.id} 
                                      className="border-l-4 border-l-blue-500 cursor-pointer hover:bg-gray-50 transition-colors"
                                      onClick={() => navigate(`/coaching/actions/${action.id}`)}
                                    >
                                      <CardHeader className="pb-2">
                                        <div className="flex justify-between items-start">
                                          <div className="flex items-center">
                                            <Avatar className="h-8 w-8 mr-2">
                                              <AvatarImage src={action.author?.profileImage || undefined} />
                                              <AvatarFallback>{getInitials(action.author?.displayName || 'User')}</AvatarFallback>
                                            </Avatar>
                                            <div>
                                              <div className="font-medium">{action.author?.displayName || 'User'}</div>
                                              <div className="text-xs text-muted-foreground">
                                                {format(new Date(action.timestamp), 'MMM d, yyyy • h:mm a')}
                                              </div>
                                            </div>
                                          </div>
                                          <div className="flex gap-2">
                                            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                              Pending
                                            </Badge>
                                          </div>
                                        </div>
                                      </CardHeader>
                                      <CardContent>
                                        <p className="whitespace-pre-wrap">{action.content}</p>
                                        
                                        {/* Date information */}
                                        <div className="mt-3 space-y-1">
                                          {action.actionDueDate && (
                                            <div className="text-sm flex items-center bg-gray-100 text-muted-foreground rounded-md px-2 py-1 w-fit">
                                              <Calendar className="h-4 w-4 mr-1.5" />
                                              Due: {format(new Date(action.actionDueDate), 'MMM d, yyyy')}
                                            </div>
                                          )}
                                          
                                          {/* Resource link */}
                                          {action.resourceLink && (
                                            <div className="text-sm flex items-center text-muted-foreground">
                                              <ExternalLink className="h-4 w-4 mr-1.5" />
                                              <a 
                                                href={action.resourceLink} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="text-primary hover:underline truncate max-w-[300px]"
                                                onClick={(e) => e.stopPropagation()}
                                              >
                                                {action.resourceLink}
                                              </a>
                                            </div>
                                          )}
                                        </div>
                                      </CardContent>
                                      <CardFooter className="pt-0 pb-3 flex justify-end">
                                        <div className="flex items-center gap-2">
                                          <Button 
                                            size="sm"
                                            variant="outline" 
                                            className="bg-green-50 hover:bg-green-100 border-green-200 text-green-700"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleToggleComplete(action.id, !action.actionCompleted);
                                            }}
                                            disabled={toggleActionCompleteMutation.isPending}
                                          >
                                            <CheckCircle className="h-4 w-4 mr-1" />
                                            Mark Complete
                                          </Button>
                                        </div>
                                      </CardFooter>
                                    </Card>
                                  ))}
                              </div>
                            </>
                          )}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="completed" className="mt-0">
            {!hasNotesToDisplay ? (
              <div className="text-center py-12">
                <CheckCircle className="h-12 w-12 text-muted-foreground/60 mx-auto mb-3" />
                <h3 className="text-lg font-medium mb-1">No completed action items</h3>
                <p className="text-muted-foreground mb-4">
                  {selectedLearner === 'all' 
                    ? 'There are no completed action items for any of your learners' 
                    : `${selectedLearner} has no completed action items`}
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <Accordion type="multiple" className="w-full space-y-4">
                  {Object.keys(filteredNotesMapping).map(learnerName => (
                    <AccordionItem key={learnerName} value={learnerName} className="border rounded-lg">
                      <AccordionTrigger className="px-4 py-2 hover:no-underline">
                        <div className="flex justify-between w-full items-center">
                          <div className="flex items-center">
                            <Avatar className="h-8 w-8 mr-3">
                              <AvatarImage src={undefined} />
                              <AvatarFallback>{getInitials(learnerName)}</AvatarFallback>
                            </Avatar>
                            <span className="font-medium">{learnerName}</span>
                          </div>
                          <div className="flex gap-2 mr-8">
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                              {countActions(learnerName).completed} Completed
                            </Badge>
                          </div>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="border-t pt-4">
                        <div className="space-y-4 px-4 pb-2">
                          {filteredNotesMapping[learnerName].map(action => (
                            <Card 
                              key={action.id} 
                              className="border-l-4 border-l-green-500 opacity-80 cursor-pointer hover:bg-gray-50 transition-colors"
                              onClick={() => navigate(`/coaching/actions/${action.id}`)}
                            >
                              <CardHeader className="pb-2">
                                <div className="flex justify-between items-start">
                                  <div className="flex items-center">
                                    <Avatar className="h-8 w-8 mr-2">
                                      <AvatarImage src={action.author?.profileImage || undefined} />
                                      <AvatarFallback>{getInitials(action.author?.displayName || 'User')}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <div className="font-medium">{action.author?.displayName || 'User'}</div>
                                      <div className="text-xs text-muted-foreground">
                                        {format(new Date(action.timestamp), 'MMM d, yyyy • h:mm a')}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex gap-2">
                                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                      Completed
                                    </Badge>
                                  </div>
                                </div>
                              </CardHeader>
                              <CardContent>
                                <p className="whitespace-pre-wrap line-through text-muted-foreground">{action.content}</p>
                                
                                {/* Date information */}
                                <div className="mt-3 space-y-1">
                                  {action.actionDueDate && (
                                    <div className="text-sm flex items-center bg-gray-100 text-muted-foreground line-through rounded-md px-2 py-1 w-fit">
                                      <Calendar className="h-4 w-4 mr-1.5" />
                                      Due: {format(new Date(action.actionDueDate), 'MMM d, yyyy')}
                                    </div>
                                  )}
                                  
                                  {/* Resource link */}
                                  {action.resourceLink && (
                                    <div className="text-sm flex items-center text-muted-foreground">
                                      <ExternalLink className="h-4 w-4 mr-1.5" />
                                      <a 
                                        href={action.resourceLink} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="text-primary hover:underline truncate max-w-[300px] line-through"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        {action.resourceLink}
                                      </a>
                                    </div>
                                  )}
                                </div>
                              </CardContent>
                              <CardFooter className="pt-0 pb-3 flex justify-end">
                                <div className="flex items-center gap-2">
                                  <Button 
                                    size="sm"
                                    variant="outline"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleToggleComplete(action.id, !action.actionCompleted);
                                    }}
                                    disabled={toggleActionCompleteMutation.isPending}
                                  >
                                    Mark as Pending
                                  </Button>
                                </div>
                              </CardFooter>
                            </Card>
                          ))}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            )}
          </TabsContent>
        </Tabs>
        
        {/* Learner Summaries Section */}
        <div className="mt-8">
          <h3 className="text-lg font-medium mb-4">Learner Summaries</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {Object.keys(notesMapping).map(learnerName => {
              const counts = countActions(learnerName);
              return (
                <Card key={learnerName} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-2">
                    <div className="flex items-center">
                      <Avatar className="h-8 w-8 mr-3">
                        <AvatarImage src={undefined} />
                        <AvatarFallback>{getInitials(learnerName)}</AvatarFallback>
                      </Avatar>
                      <CardTitle className="text-base">{learnerName}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center">
                        <div className="w-3 h-3 rounded-full bg-blue-500 mr-2"></div>
                        <span>Pending: {counts.pending}</span>
                      </div>
                      <div className="flex items-center">
                        <div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                        <span>Completed: {counts.completed}</span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="pt-0 pb-3">
                    <div className="text-xs text-muted-foreground">
                      Total Notes: {counts.total}
                    </div>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}