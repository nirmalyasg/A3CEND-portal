import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { format, parseISO } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { 
  FileText,
  Search,
  Users,
  Calendar
} from "lucide-react";

interface CoachingCompanyNotesManagementProps {
  engagementId?: string | null;
  coacheeId?: string | null;
}

interface SessionNote {
  id: number;
  sessionId: number;
  userId: number;
  noteType: string;
  content: string;
  templateId?: number;
  createdAt: string;
  updatedAt?: string;
  userName?: string;
  sessionDate?: string;
  coachName?: string;
  learnerName?: string;
  engagementId?: number;
}



const CoachingCompanyNotesManagement: React.FC<CoachingCompanyNotesManagementProps> = ({
  engagementId,
  coacheeId
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [noteTypeFilter, setNoteTypeFilter] = useState("all");

  // Query for session notes
  const { data: notesResponse, isLoading: notesLoading } = useQuery({
    queryKey: ['coaching-company-notes', engagementId, coacheeId],
    queryFn: () => {
      let url = '/api/coaching-company/session-notes';
      const params = new URLSearchParams();
      if (engagementId) params.append('engagement', engagementId);
      if (coacheeId) params.append('coachee', coacheeId);
      if (params.toString()) url += '?' + params.toString();
      return fetch(url).then(res => res.json());
    }
  });

  const notes: SessionNote[] = notesResponse?.data || [];

  const filteredNotes = notes.filter(note => {
    const matchesSearch = !searchTerm || 
      note.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.userName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.coachName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.learnerName?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = noteTypeFilter === "all" || note.noteType === noteTypeFilter;
    
    return matchesSearch && matchesType;
  });



  const title = engagementId ? `Session Notes for Engagement ${engagementId}` : 
               coacheeId ? `Session Notes for Coachee ${coacheeId}` : 
               'Session Notes Management';

  const description = engagementId ? `View session notes for engagement #${engagementId}` :
                     coacheeId ? `View session notes for coachee #${coacheeId}` :
                     'View and manage session notes from all coaching sessions';

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
              {/* Filters */}
              <div className="flex gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search notes, participants, or content..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
                <select
                  value={noteTypeFilter}
                  onChange={(e) => setNoteTypeFilter(e.target.value)}
                  className="rounded-md border border-input bg-background px-3 py-2"
                >
                  <option value="all">All Types</option>
                  <option value="session_notes">Session Notes</option>
                  <option value="action_items">Action Items</option>
                  <option value="progress_notes">Progress Notes</option>
                  <option value="feedback">Feedback</option>
                </select>
              </div>

              {/* Notes List */}
              {notesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-muted-foreground">Loading notes...</div>
                </div>
              ) : filteredNotes.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-muted-foreground">No notes found</h3>
                  <p className="text-sm text-muted-foreground">
                    {searchTerm || noteTypeFilter !== "all" 
                      ? "Try adjusting your filters"
                      : "No session notes have been created yet"}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredNotes.map((note) => (
                    <Card key={note.id} className="border-l-4 border-l-primary">
                      <CardContent className="p-4">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline">{note.noteType}</Badge>
                                {note.templateId && (
                                  <Badge variant="secondary">
                                    <Template className="h-3 w-3 mr-1" />
                                    Template
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1">
                                  <Users className="h-4 w-4" />
                                  {note.coachName && note.learnerName ? 
                                    `${note.coachName} → ${note.learnerName}` : 
                                    note.userName}
                                </div>
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-4 w-4" />
                                  {note.sessionDate ? 
                                    format(parseISO(note.sessionDate), 'MMM dd, yyyy') :
                                    format(parseISO(note.createdAt), 'MMM dd, yyyy')}
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <div className="prose prose-sm max-w-none">
                            <p className="text-sm whitespace-pre-wrap">{note.content}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CoachingCompanyNotesManagement;
