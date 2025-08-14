import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format, parseISO } from "date-fns";
import { 
  Calendar,
  Clock,
  Users,
  Video,
  FileText,
  Filter,
  Search
} from "lucide-react";

interface CoachingCompanySessionsManagementProps {
  engagementId?: string | null;
  coacheeId?: string | null;
}

interface CoachingSession {
  id: number;
  coachId: number;
  learnerId: number;
  scheduledAt: string;
  duration: number;
  status: string;
  sessionType: string;
  meetingLink?: string;
  notes?: string;
  coachName?: string;
  learnerName?: string;
  engagementId?: number;
}

const CoachingCompanySessionsManagement: React.FC<CoachingCompanySessionsManagementProps> = ({
  engagementId,
  coacheeId
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Query for all sessions or filtered by engagement/coachee
  const { data: sessionsResponse, isLoading } = useQuery({
    queryKey: ['coaching-company-sessions', engagementId, coacheeId],
    queryFn: () => {
      let url = '/api/coaching-company/sessions';
      const params = new URLSearchParams();
      if (engagementId) params.append('engagement', engagementId);
      if (coacheeId) params.append('coachee', coacheeId);
      if (params.toString()) url += '?' + params.toString();
      return fetch(url).then(res => res.json());
    }
  });

  const sessions: CoachingSession[] = sessionsResponse?.data || [];

  const filteredSessions = sessions.filter(session => {
    const matchesSearch = !searchTerm || 
      session.coachName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.learnerName?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || session.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    const statusColors = {
      scheduled: "bg-blue-100 text-blue-800",
      completed: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800",
      in_progress: "bg-yellow-100 text-yellow-800"
    };
    
    return (
      <Badge className={statusColors[status as keyof typeof statusColors] || "bg-gray-100 text-gray-800"}>
        {status}
      </Badge>
    );
  };

  const title = engagementId ? `Sessions for Engagement ${engagementId}` : 
               coacheeId ? `Sessions for Coachee ${coacheeId}` : 
               'Session Management';

  const description = engagementId ? `Manage sessions for engagement #${engagementId}` :
                     coacheeId ? `View sessions for coachee #${coacheeId}` :
                     'Manage all coaching sessions across your engagements';

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by coach or learner name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-md border border-input bg-background px-3 py-2"
            >
              <option value="all">All Statuses</option>
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="in_progress">In Progress</option>
            </select>
          </div>

          {/* Sessions List */}
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-muted-foreground">Loading sessions...</div>
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-muted-foreground">No sessions found</h3>
              <p className="text-sm text-muted-foreground">
                {searchTerm || statusFilter !== "all" 
                  ? "Try adjusting your filters"
                  : "No coaching sessions have been scheduled yet"}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSessions.map((session) => (
                <Card key={session.id} className="border-l-4 border-l-primary">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{session.coachName}</span>
                          <span className="text-muted-foreground">coaching</span>
                          <span className="font-medium">{session.learnerName}</span>
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {format(parseISO(session.scheduledAt), 'MMM dd, yyyy')}
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {format(parseISO(session.scheduledAt), 'HH:mm')}
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {session.duration} minutes
                          </div>
                        </div>

                        {session.sessionType && (
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{session.sessionType}</Badge>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {getStatusBadge(session.status)}
                        {session.meetingLink && (
                          <Button size="sm" variant="outline">
                            <Video className="h-4 w-4 mr-1" />
                            Join
                          </Button>
                        )}
                        {session.notes && (
                          <Button size="sm" variant="outline">
                            <FileText className="h-4 w-4 mr-1" />
                            Notes
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CoachingCompanySessionsManagement;