import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Card, 
  CardContent,
  CardFooter
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Search, 
  BookOpen, 
  Video, 
  FileText, 
  ExternalLink,
  Loader2 
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface CourseBrowserProps {
  onSelectResource: (resource: {
    id: number;
    title: string;
    url: string;
    courseId: number;
    courseName: string;
    type?: string;
  }) => void;
}

export default function CourseBrowser({ onSelectResource }: CourseBrowserProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTab, setSelectedTab] = useState('courses');
  
  // Fetch courses
  const { data: courses, isLoading: coursesLoading } = useQuery({
    queryKey: ['/api/courses'],
    queryFn: async () => {
      const response = await fetch('/api/courses');
      if (!response.ok) {
        throw new Error('Failed to fetch courses');
      }
      return response.json();
    },
  });
  
  // Fetch course content when a course is selected
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const { data: courseContent, isLoading: contentLoading } = useQuery({
    queryKey: ['/api/courses', selectedCourseId, 'content'],
    queryFn: async () => {
      if (!selectedCourseId) return null;
      const response = await fetch(`/api/courses/${selectedCourseId}/content`);
      if (!response.ok) {
        throw new Error('Failed to fetch course content');
      }
      return response.json();
    },
    enabled: !!selectedCourseId,
  });
  
  // Filter courses based on search query
  const filteredCourses = courses?.data?.filter((course: any) => 
    course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    course.description.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];
  
  // Filter content based on search query
  const filteredContent = courseContent?.data?.filter((content: any) => 
    content.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (content.description && content.description.toLowerCase().includes(searchQuery.toLowerCase()))
  ) || [];
  
  // Content type icons
  const contentTypeIcons: Record<string, React.ReactNode> = {
    'document': <FileText className="h-4 w-4" />,
    'video': <Video className="h-4 w-4" />,
    'article': <BookOpen className="h-4 w-4" />,
    'link': <ExternalLink className="h-4 w-4" />,
  };
  
  // Function to handle course selection
  const handleCourseSelect = (courseId: number) => {
    setSelectedCourseId(courseId);
    setSelectedTab('content');
  };
  
  // Function to handle resource selection
  const handleResourceSelect = (content: any, courseName: string) => {
    onSelectResource({
      id: content.id,
      title: content.title,
      url: content.url,
      courseId: content.courseId,
      courseName: courseName,
      type: content.contentType
    });
  };
  
  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Search courses and content..." 
          className="pl-8"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>
      
      <Tabs defaultValue="courses" value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList className="w-full">
          <TabsTrigger value="courses" className="flex-1">Courses</TabsTrigger>
          <TabsTrigger 
            value="content" 
            className="flex-1"
            disabled={!selectedCourseId}
          >
            Course Content
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="courses" className="space-y-4 mt-2">
          {coursesLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary/70" />
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {searchQuery ? 'No courses match your search' : 'No courses available'}
            </div>
          ) : (
            <ScrollArea className="h-[300px] pr-4">
              <div className="space-y-2">
                {filteredCourses.map((course: any) => (
                  <Card 
                    key={course.id} 
                    className={cn(
                      "cursor-pointer hover:bg-accent transition-colors",
                      selectedCourseId === course.id && "border-primary bg-primary/10"
                    )}
                    onClick={() => handleCourseSelect(course.id)}
                  >
                    <CardContent className="p-4">
                      <div className="space-y-1">
                        <div className="font-medium">{course.title}</div>
                        <div className="text-sm text-muted-foreground line-clamp-2">
                          {course.description}
                        </div>
                        <div className="flex flex-wrap gap-1 mt-2">
                          <Badge variant="outline">{course.format}</Badge>
                          <Badge variant="outline">{course.category}</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </TabsContent>
        
        <TabsContent value="content" className="space-y-4 mt-2">
          {!selectedCourseId ? (
            <div className="text-center py-8 text-muted-foreground">
              Select a course to browse content
            </div>
          ) : contentLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary/70" />
            </div>
          ) : filteredContent.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {searchQuery ? 'No content matches your search' : 'No content available for this course'}
            </div>
          ) : (
            <ScrollArea className="h-[300px] pr-4">
              <div className="space-y-2">
                {filteredContent.map((content: any) => {
                  const course = filteredCourses.find((c: any) => c.id === content.courseId);
                  const courseName = course?.title || 'Unknown Course';
                  
                  return (
                    <Card 
                      key={content.id} 
                      className="cursor-pointer hover:bg-accent transition-colors"
                      onClick={() => handleResourceSelect(content, courseName)}
                    >
                      <CardContent className="p-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="flex-shrink-0">
                              {contentTypeIcons[content.contentType] || <FileText className="h-4 w-4" />}
                            </span>
                            <span className="font-medium">{content.title}</span>
                          </div>
                          {content.description && (
                            <div className="text-sm text-muted-foreground line-clamp-2 pl-6">
                              {content.description}
                            </div>
                          )}
                          <div className="flex flex-wrap gap-1 mt-2 pl-6">
                            <Badge variant="outline">{content.contentType}</Badge>
                            <Badge variant="secondary" className="text-xs">
                              {courseName}
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </ScrollArea>
          )}
          
          {selectedCourseId && (
            <div className="pt-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => {
                  setSelectedCourseId(null);
                  setSelectedTab('courses');
                }}
              >
                Back to Courses
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}