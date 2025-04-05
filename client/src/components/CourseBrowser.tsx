import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, Filter, File, FileText, Video, Link as LinkIcon, ExternalLink, Plus, Check } from "lucide-react";

interface CourseResource {
  id: number;
  courseId: number;
  title: string;
  contentType: string;
  fileKey?: string;
  url: string;
  category?: string;
  description?: string;
  metadata?: {
    fileSize?: number;
    mimeType?: string;
    duration?: number;
  };
  courseName?: string;
}

interface Course {
  id: number;
  title: string;
  description: string;
  imageUrl?: string;
  category?: string;
}

interface CourseBrowserProps {
  onSelectResource: (resource: CourseResource) => void;
  buttonText?: string;
  selectedResourceId?: number;
}

export function CourseBrowser({ onSelectResource, buttonText = "Attach Resource", selectedResourceId }: CourseBrowserProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);
  const [selectedType, setSelectedType] = useState<string | undefined>(undefined);
  const [selectedCourse, setSelectedCourse] = useState<number | undefined>(undefined);

  // Fetch all courses
  const { data: coursesData, isLoading: loadingCourses } = useQuery<{ success: boolean, data: Course[] }>({
    queryKey: ["/api/courses"],
    enabled: isOpen,
  });

  // Fetch all course content
  const { data: contentData, isLoading: loadingContent } = useQuery<{ success: boolean, data: CourseResource[] }>({
    queryKey: ["/api/courses/all-content"],
    enabled: isOpen,
  });

  const courses = coursesData?.data || [];
  const allResources = contentData?.data || [];

  // Apply filters
  const filteredResources = allResources.filter((resource) => {
    // Filter by search term
    const matchesSearch = searchTerm 
      ? resource.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (resource.description?.toLowerCase().includes(searchTerm.toLowerCase()) || false)
      : true;
    
    // Filter by category
    const matchesCategory = selectedCategory ? resource.category === selectedCategory : true;
    
    // Filter by content type
    const matchesType = selectedType ? resource.contentType === selectedType : true;
    
    // Filter by course
    const matchesCourse = selectedCourse ? resource.courseId === selectedCourse : true;
    
    return matchesSearch && matchesCategory && matchesType && matchesCourse;
  });

  // Get unique categories and content types for filters
  const categories = Array.from(
    new Set(
      allResources
        .map(r => r.category)
        .filter((category): category is string => Boolean(category))
    )
  );
  const contentTypes = Array.from(new Set(allResources.map(r => r.contentType)));

  // Format file size for display
  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "Unknown";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Format duration for display
  const formatDuration = (seconds?: number) => {
    if (!seconds) return "";
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // Handle resource selection
  const handleSelectResource = (resource: CourseResource) => {
    // Add courseName to the resource before passing it to the callback
    const enrichedResource = {
      ...resource,
      courseName: courses.find(c => c.id === resource.courseId)?.title || `Course ${resource.courseId}`
    };
    onSelectResource(enrichedResource);
    setIsOpen(false);
  };

  // Reset filters when dialog opens
  useEffect(() => {
    if (isOpen) {
      setSearchTerm("");
      setSelectedCategory(undefined);
      setSelectedType(undefined);
      setSelectedCourse(undefined);
    }
  }, [isOpen]);

  // Get icon for content type
  const getContentTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'video':
        return <Video className="h-4 w-4" />;
      case 'pdf':
        return <FileText className="h-4 w-4" />;
      case 'document':
        return <File className="h-4 w-4" />;
      case 'link':
        return <LinkIcon className="h-4 w-4" />;
      default:
        return <File className="h-4 w-4" />;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full flex items-center justify-center gap-2">
          <Plus className="h-4 w-4" />
          {buttonText}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[900px] sm:max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Course Resources Library</DialogTitle>
        </DialogHeader>
        
        <div className="flex flex-col space-y-4">
          {/* Search and filters */}
          <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search resources..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            <div className="flex space-x-2">
              <Select 
                value={selectedType || ""}
                onValueChange={(value) => setSelectedType(value === "" ? undefined : value)}
              >
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Content Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value=""><span className="text-muted-foreground">All Types</span></SelectItem>
                  {contentTypes.map(type => (
                    <SelectItem key={type} value={type}>
                      <div className="flex items-center gap-2">
                        {getContentTypeIcon(type)}
                        <span>{type}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select 
                value={selectedCategory || ""}
                onValueChange={(value) => setSelectedCategory(value === "" ? undefined : value)}
              >
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value=""><span className="text-muted-foreground">All Categories</span></SelectItem>
                  {categories.map(category => (
                    <SelectItem key={category} value={category}>{category}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {/* Course selector */}
          <Select 
            value={selectedCourse?.toString() || ""} 
            onValueChange={(value) => setSelectedCourse(value ? parseInt(value) : undefined)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select Course" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value=""><span className="text-muted-foreground">All Courses</span></SelectItem>
              {courses.map(course => (
                <SelectItem key={course.id} value={course.id.toString()}>{course.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {/* Resources list */}
          {loadingContent || loadingCourses ? (
            <div className="flex justify-center py-8">
              <div className="animate-pulse space-y-4 w-full">
                <div className="h-12 bg-gray-200 rounded w-full"></div>
                <div className="h-12 bg-gray-200 rounded w-full"></div>
                <div className="h-12 bg-gray-200 rounded w-full"></div>
              </div>
            </div>
          ) : filteredResources.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <File className="mx-auto h-12 w-12 opacity-20 mb-2" />
              <p>No resources match your filters</p>
              {searchTerm || selectedCategory || selectedType || selectedCourse ? (
                <Button 
                  variant="ghost" 
                  className="mt-2"
                  onClick={() => {
                    setSearchTerm("");
                    setSelectedCategory(undefined);
                    setSelectedType(undefined);
                    setSelectedCourse(undefined);
                  }}
                >
                  Clear Filters
                </Button>
              ) : null}
            </div>
          ) : (
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-2">
                {filteredResources.map((resource) => {
                  const isSelected = selectedResourceId === resource.id;
                  return (
                    <Card 
                      key={resource.id} 
                      className={`cursor-pointer hover:bg-gray-50 transition-colors ${isSelected ? 'border-primary border-2' : ''}`}
                      onClick={() => handleSelectResource(resource)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start space-x-3">
                            <div className={`p-2.5 rounded-md mt-0.5 ${
                              resource.contentType.toLowerCase() === 'video' ? 'bg-red-100' :
                              resource.contentType.toLowerCase() === 'pdf' ? 'bg-blue-100' :
                              resource.contentType.toLowerCase() === 'document' ? 'bg-green-100' : 'bg-gray-100'
                            }`}>
                              {getContentTypeIcon(resource.contentType)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium truncate">{resource.title}</div>
                              <div className="text-sm text-muted-foreground truncate">
                                {courses.find(c => c.id === resource.courseId)?.title || `Course ${resource.courseId}`}
                              </div>
                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                <Badge variant="outline" className="text-xs">
                                  {resource.contentType}
                                </Badge>
                                {resource.metadata?.fileSize && (
                                  <Badge variant="outline" className="text-xs">
                                    {formatFileSize(resource.metadata.fileSize)}
                                  </Badge>
                                )}
                                {resource.metadata?.duration && (
                                  <Badge variant="outline" className="text-xs">
                                    {formatDuration(resource.metadata.duration)}
                                  </Badge>
                                )}
                                {resource.category && (
                                  <Badge variant="outline" className="text-xs bg-gray-50">
                                    {resource.category}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                          {isSelected ? (
                            <Badge className="bg-green-100 text-green-800 border-none gap-1">
                              <Check className="h-3.5 w-3.5" />
                              Selected
                            </Badge>
                          ) : (
                            <Button size="sm" variant="ghost" className="rounded-full p-2 h-8 w-8">
                              <Plus className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </ScrollArea>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}