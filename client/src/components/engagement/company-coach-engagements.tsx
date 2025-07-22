import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Eye, Calendar, Users, Building2 } from "lucide-react";
import { format } from "date-fns";

export default function CompanyCoachEngagements() {
  console.log('🔴 RENDERING CompanyCoachEngagements component');
  
  const { data: engagements, isLoading, error } = useQuery({
    queryKey: ["/api/coach/engagements"],
    queryFn: async () => {
      const response = await fetch("/api/coach/engagements", {
        credentials: "include"
      });
      if (!response.ok) throw new Error("Failed to fetch engagements");
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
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
            <p>Error loading engagements: {error.message}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const engagementData = engagements?.data || [];
  
  console.log('CompanyCoachEngagements - Raw response:', engagements);
  console.log('CompanyCoachEngagements - Engagement data:', engagementData);
  console.log('CompanyCoachEngagements - Number of engagements:', engagementData.length);

  if (engagementData.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-muted-foreground">
            <Building2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium mb-2">No Engagements Assigned</p>
            <p className="text-sm">
              You don't have any engagements assigned to you yet.
              Contact your coaching company administrator for assignments.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {engagementData.map((engagement: any) => (
        <Card key={engagement.id} className="hover:shadow-md transition-shadow">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">{engagement.title}</CardTitle>
                <CardDescription className="flex items-center space-x-2 mt-1">
                  <span className="capitalize">{engagement.type}</span>
                  {engagement.clientCompanyName && (
                    <>
                      <span>•</span>
                      <span>{engagement.clientCompanyName}</span>
                    </>
                  )}
                </CardDescription>
              </div>
              <Badge variant={engagement.status === 'active' ? 'default' : 'secondary'}>
                {engagement.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {engagement.description && (
              <p className="text-sm text-muted-foreground mb-4">
                {engagement.description}
              </p>
            )}
            
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                {engagement.startDate && (
                  <div className="flex items-center space-x-1">
                    <Calendar className="h-4 w-4" />
                    <span>
                      {format(new Date(engagement.startDate), 'MMM d, yyyy')}
                      {engagement.endDate && 
                        ` - ${format(new Date(engagement.endDate), 'MMM d, yyyy')}`
                      }
                    </span>
                  </div>
                )}
              </div>
              
              <Button variant="outline" size="sm">
                <Eye className="h-4 w-4 mr-2" />
                View Details
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}