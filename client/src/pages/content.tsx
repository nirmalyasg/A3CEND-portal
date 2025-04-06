import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Search, Filter, BookOpen } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Link, useLocation } from "wouter";

interface Course {
  id: number;
  title: string;
  description: string;
  category: string;
  format?: string;
  difficulty?: string;
  estimatedDuration?: number;
  skillIds?: number[];
}

export default function ContentPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  
  // Fetch all courses to display as content
  const { data: courses, isLoading } = useQuery<{ data: Course[] }>({
    queryKey: ['/api/courses'],
    select: (response: unknown) => {
      // Handle the unknown response type safely
      if (response && typeof response === 'object' && 'data' in response) {
        return response as { data: Course[] };
      }
      return { data: [] };
    }
  });

  // Filter content based on search term
  const filteredContent = !courses?.data ? [] : courses.data.filter((course: Course) => 
    (course.title && course.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (course.description && course.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (course.category && course.category.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Content</h1>
            <p className="text-gray-600 mt-1">
              Browse and manage available content
            </p>
          </div>
          {user?.isAdmin && (
            <Button asChild>
              <Link href="/courses?create=true">
                <Plus className="h-4 w-4 mr-2" />
                Create Content
              </Link>
            </Button>
          )}
        </div>

        {/* Search and Filters */}
        <div className="mb-6 flex flex-wrap gap-4">
          <div className="flex-1 min-w-[250px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input 
                placeholder="Search content by title, description, or category..." 
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <Button variant="outline" size="icon" className="h-10 w-10">
            <Filter className="h-4 w-4" />
          </Button>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filteredContent.length === 0 ? (
          <div className="text-center py-16 border rounded-lg bg-muted/10">
            <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <h3 className="text-xl font-medium">No content found</h3>
            <p className="text-muted-foreground mt-1">
              {searchTerm ? "Try adjusting your search query" : "Create some content to get started"}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredContent.map((content: Course) => (
              <Card
                key={content.id}
                className="cursor-pointer hover:shadow-lg transition-all border border-primary/10 overflow-hidden group bg-white"
                onClick={() => navigate(`/courses/${content.id}`)}
              >
                <div className="h-2 bg-gradient-to-r from-primary to-blue-500"></div>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xl group-hover:text-primary transition-colors">
                    {content.title}
                  </CardTitle>
                  <CardDescription className="line-clamp-2">
                    {content.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm mb-3">
                    <div className="flex items-center gap-2">
                      <div className="bg-primary/10 p-1.5 rounded-full">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z"></path><path d="M10 2c1 .5 2 2 2 5"></path></svg>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Category</p>
                        <p className="font-medium">{content.category}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <div className="bg-primary/10 p-1.5 rounded-full">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M12 2H2v10h10V2Z"></path><path d="M22 12h-9.1l-1.2 2H22v8H12v-8"></path><path d="M12 10.6V12H2v-1.4"></path><path d="m2 7 5 3 5-3"></path></svg>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Format</p>
                        <p className="font-medium">{content.format?.replace('-', ' ') || 'self-paced'}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <div className="bg-primary/10 p-1.5 rounded-full">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M12 20v-8"></path><path d="M18 20V9.87a4 4 0 0 0-1.36-3L12 3 7.36 6.87a4 4 0 0 0-1.36 3V20"></path><path d="m12 12-2 1.67c-.5.33-.5 1.33 0 1.66l2 1.34 2-1.34c.5-.33.5-1.33 0-1.66L12 12Z"></path></svg>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Difficulty</p>
                        <p className="font-medium capitalize">{content.difficulty || 'beginner'}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <div className="bg-primary/10 p-1.5 rounded-full">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Duration</p>
                        <p className="font-medium">{content.estimatedDuration || 60} min</p>
                      </div>
                    </div>
                  </div>
                  
                  {content.skillIds && content.skillIds.length > 0 && (
                    <div className="border-t pt-3">
                      <p className="text-xs text-muted-foreground mb-2">Skills</p>
                      <div className="flex flex-wrap gap-1.5">
                        {/* If we had skills data, we could map it here */}
                        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 hover:bg-primary/10">
                          Leadership
                        </Badge>
                        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 hover:bg-primary/10">
                          Communication
                        </Badge>
                        {content.skillIds.length > 2 && (
                          <Badge variant="outline" className="bg-muted/50">
                            +{content.skillIds.length - 2} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}