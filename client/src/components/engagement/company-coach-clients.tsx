import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Eye, Mail, User, Building2, Calendar } from "lucide-react";
import { format } from "date-fns";

export default function CompanyCoachClients() {
  const { data: clients, isLoading, error } = useQuery({
    queryKey: ["/api/coach/clients"],
    queryFn: async () => {
      const response = await fetch("/api/coach/clients", {
        credentials: "include"
      });
      if (!response.ok) throw new Error("Failed to fetch clients");
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <div className="flex items-center space-x-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-24" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-2/3" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-muted-foreground">
            <p>Error loading clients: {error.message}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const clientData = clients?.data || [];
  
  console.log('CompanyCoachClients - Raw response:', clients);
  console.log('CompanyCoachClients - Client data:', clientData);
  console.log('CompanyCoachClients - Number of clients:', clientData.length);

  if (clientData.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-muted-foreground">
            <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium mb-2">No Clients Assigned</p>
            <p className="text-sm">
              You don't have any clients assigned to you yet.
              Contact your coaching company administrator for client assignments.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {clientData.map((client: any) => (
        <Card key={client.id} className="hover:shadow-md transition-shadow">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Avatar>
                  <AvatarImage src={""} />
                  <AvatarFallback>
                    {(client.user?.displayName || client.user?.username || 'U').substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-lg">
                    {client.user?.displayName || client.user?.username || 'Unknown Client'}
                  </CardTitle>
                  <CardDescription className="flex items-center space-x-2">
                    <span className="capitalize">{client.role}</span>
                    {client.engagement?.title && (
                      <>
                        <span>•</span>
                        <span>{client.engagement.title}</span>
                      </>
                    )}
                  </CardDescription>
                </div>
              </div>
              <Badge variant={client.status === 'active' ? 'default' : 'secondary'}>
                {client.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {client.user?.email && (
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span>{client.user.email}</span>
                </div>
              )}
              
              {client.engagement?.type && (
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <Building2 className="h-4 w-4" />
                  <span>Engagement Type: {client.engagement.type}</span>
                </div>
              )}

              {client.joinedAt && (
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>Joined: {format(new Date(client.joinedAt), 'MMM d, yyyy')}</span>
                </div>
              )}

              {client.notes && (
                <div className="mt-3 p-3 bg-muted rounded-md">
                  <p className="text-sm">{client.notes}</p>
                </div>
              )}

              <div className="flex items-center justify-end pt-2">
                <Button variant="outline" size="sm">
                  <Eye className="h-4 w-4 mr-2" />
                  View Profile
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}