import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { 
  Calendar, 
  Clock, 
  Search, 
  CheckCircle, 
  AlertCircle, 
  Plus,
  Filter,
  FileText,
  User
} from "lucide-react";
import ActionItemPanel from "@/components/ActionItemPanel";
import { format } from "date-fns";
import CoachModernNotesAndActions from "@/components/coach-modern-notes-and-actions";

interface ActionItem {
  id: number;
  content: string;
  actionDueDate?: string;
  actionCompleted: boolean;
  isPrivate: boolean;
  createdAt: string;
  author?: {
    id: number;
    displayName: string;
  };
  session?: {
    id: number;
    topic?: string;
    scheduledAt: string;
  };
  goal?: {
    id: number;
    title: string;
  };
}

export default function ActionsPage() {
  return <CoachModernNotesAndActions showOnlyActions={true} />;
}

function ActionsPageOld() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [showActionPanel, setShowActionPanel] = useState(false);
  const [selectedAction, setSelectedAction] = useState<ActionItem | null>(null);

  const { data: notesData, isLoading, refetch } = useQuery({
    queryKey: ['/api/direct-notes'],
    // Use the default query function from queryClient.ts which includes proper error handling
  });

  const allNotes = notesData?.data || [];
  const actionItems = allNotes.filter((note: any) => 
    note.noteType === 'action_item' || note.isAction
  );

  const pendingActions = actionItems.filter((action: ActionItem) => !action.actionCompleted);
  const completedActions = actionItems.filter((action: ActionItem) => action.actionCompleted);
  const overdueActions = actionItems.filter((action: ActionItem) => 
    !action.actionCompleted && 
    action.actionDueDate && 
    new Date(action.actionDueDate) < new Date()
  );

  const filteredActions = () => {
    let filtered = actionItems;
    
    switch (activeTab) {
      case 'pending':
        filtered = pendingActions;
        break;
      case 'completed':
        filtered = completedActions;
        break;
      case 'overdue':
        filtered = overdueActions;
        break;
      default:
        filtered = actionItems;
    }

    if (searchTerm) {
      filtered = filtered.filter((action: ActionItem) =>
        action.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        action.author?.displayName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    return filtered;
  };

  const handleCreateAction = () => {
    setSelectedAction(null);
    setShowActionPanel(true);
  };

  const handleEditAction = (action: ActionItem) => {
    setSelectedAction(action);
    setShowActionPanel(true);
  };

  const getStatusBadge = (action: ActionItem) => {
    if (action.actionCompleted) {
      return <Badge variant="default" className="bg-green-100 text-green-800">Completed</Badge>;
    }
    if (action.actionDueDate && new Date(action.actionDueDate) < new Date()) {
      return <Badge variant="destructive">Overdue</Badge>;
    }
    return <Badge variant="secondary">Pending</Badge>;
  };

  const getPriorityColor = (action: ActionItem) => {
    if (action.actionCompleted) return "border-green-200";
    if (action.actionDueDate && new Date(action.actionDueDate) < new Date()) return "border-red-200";
    return "border-gray-200";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Action Items</h1>
          <p className="text-muted-foreground">
            Track and manage coaching action items and follow-ups
          </p>
        </div>
        <Button onClick={handleCreateAction} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Create Action Item
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{actionItems.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{pendingActions.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{completedActions.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{overdueActions.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search action items..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Action Items List */}
      <Card>
        <CardHeader>
          <CardTitle>Action Items</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all">All ({actionItems.length})</TabsTrigger>
              <TabsTrigger value="pending">Pending ({pendingActions.length})</TabsTrigger>
              <TabsTrigger value="completed">Completed ({completedActions.length})</TabsTrigger>
              <TabsTrigger value="overdue">Overdue ({overdueActions.length})</TabsTrigger>
            </TabsList>
            
            <TabsContent value={activeTab} className="mt-4">
              <ScrollArea className="h-[600px]">
                <div className="space-y-4">
                  {isLoading ? (
                    <div className="text-center py-8">Loading action items...</div>
                  ) : filteredActions().length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      No action items found.
                    </div>
                  ) : (
                    filteredActions().map((action: ActionItem) => (
                      <Card 
                        key={action.id} 
                        className={`cursor-pointer transition-all hover:shadow-md ${getPriorityColor(action)}`}
                        onClick={() => handleEditAction(action)}
                      >
                        <CardHeader className="pb-3">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2">
                              {getStatusBadge(action)}
                              {action.isPrivate && (
                                <Badge variant="outline" className="text-xs">Private</Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <User className="h-4 w-4" />
                              {action.author?.displayName || 'Unknown'}
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="space-y-3">
                            <p className="text-sm leading-relaxed">{action.content}</p>
                            
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <div className="flex items-center gap-4">
                                {action.actionDueDate && (
                                  <div className="flex items-center gap-1">
                                    <Calendar className="h-3 w-3" />
                                    Due: {format(new Date(action.actionDueDate), 'MMM d, yyyy')}
                                  </div>
                                )}
                                <div className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  Created: {format(new Date(action.createdAt), 'MMM d, yyyy')}
                                </div>
                              </div>
                              {action.session?.topic && (
                                <div className="flex items-center gap-1">
                                  <FileText className="h-3 w-3" />
                                  {action.session.topic}
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Action Item Panel */}
      {showActionPanel && (
        <ActionItemPanel
          isAction={true}
          setIsAction={setShowActionPanel}
          onSelectResource={() => {}}
          selectedResource={null}
          actionDueDate={selectedAction?.actionDueDate ? new Date(selectedAction.actionDueDate) : undefined}
          setActionDueDate={() => {}}
          learnerId={user?.id || 0}
          setSelectedGoal={() => {}}
          selectedGoal={selectedAction?.goal?.id}
          handleSaveNote={() => {
            setShowActionPanel(false);
            refetch();
          }}
          createNoteMutation={{} as any}
          editNote={selectedAction}
          noteContent={selectedAction?.content || ''}
          setNoteContent={() => {}}
          showIsPrivate={true}
          isPrivate={selectedAction?.isPrivate || false}
          setIsPrivate={() => {}}
          progressStage="none"
          setProgressStage={() => {}}
        />
      )}
    </div>
  );
}