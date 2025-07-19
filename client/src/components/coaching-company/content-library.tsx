import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  BookOpen, 
  Video,
  FileText,
  Clock,
  Users,
  Search,
  Filter,
  Eye,
  AlertCircle,
  Loader2
} from "lucide-react";

export default function ContentLibrary() {
  const [location, navigate] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedFormat, setSelectedFormat] = useState("all");

  // Fetch courses
  const { data: coursesResponse, isLoading: coursesLoading, error: coursesError } = useQuery({
    queryKey: ['/api/courses'],
  });
  const courses = coursesResponse?.data || [];

  // Fetch webinars
  const { data: webinarsResponse, isLoading: webinarsLoading, error: webinarsError } = useQuery({
    queryKey: ['/api/webinars'],
  });
  const webinars = webinarsResponse?.data || [];

  // Fetch e-learning courses
  const { data: elearningResponse, isLoading: elearningLoading, error: elearningError } = useQuery({
    queryKey: ['/api/elearning-courses'],
  });
  const elearningCourses = elearningResponse?.data || [];

  const isLoading = coursesLoading || webinarsLoading || elearningLoading;
  const hasError = coursesError || webinarsError || elearningError;

  // Filter and search content
  const filteredCourses = courses.filter((course: any) => {
    const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || course.category === selectedCategory;
    const matchesFormat = selectedFormat === "all" || course.format === selectedFormat;
    return matchesSearch && matchesCategory && matchesFormat;
  });

  const filteredWebinars = webinars.filter((webinar: any) => {
    const matchesSearch = webinar.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         webinar.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFormat = selectedFormat === "all" || selectedFormat === "webinar";
    return matchesSearch && matchesFormat;
  });

  const filteredElearning = elearningCourses.filter((course: any) => {
    const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFormat = selectedFormat === "all" || course.format === selectedFormat;
    return matchesSearch && matchesFormat;
  });

  // Get unique categories
  const categories = [...new Set(courses.map((course: any) => course.category))];

  const renderStats = () => (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center">
            <BookOpen className="h-4 w-4 mr-2" />
            Courses
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{courses.length}</div>
          <p className="text-xs text-muted-foreground">Available courses</p>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center">
            <Video className="h-4 w-4 mr-2" />
            Webinars
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{webinars.length}</div>
          <p className="text-xs text-muted-foreground">Live & recorded</p>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center">
            <FileText className="h-4 w-4 mr-2" />
            E-Learning
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{elearningCourses.length}</div>
          <p className="text-xs text-muted-foreground">Interactive content</p>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center">
            <Users className="h-4 w-4 mr-2" />
            Total Content
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {courses.length + webinars.length + elearningCourses.length}
          </div>
          <p className="text-xs text-muted-foreground">All content items</p>
        </CardContent>
      </Card>
    </div>
  );

  const renderFilters = () => (
    <div className="flex flex-col sm:flex-row gap-4 mb-6">
      <div className="flex-1">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search content..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>
      
      <Select value={selectedCategory} onValueChange={setSelectedCategory}>
        <SelectTrigger className="w-full sm:w-[180px]">
          <SelectValue placeholder="Category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Categories</SelectItem>
          {categories.map((category) => (
            <SelectItem key={category} value={category}>
              {category}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      
      <Select value={selectedFormat} onValueChange={setSelectedFormat}>
        <SelectTrigger className="w-full sm:w-[180px]">
          <SelectValue placeholder="Format" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Formats</SelectItem>
          <SelectItem value="course">Course</SelectItem>
          <SelectItem value="webinar">Webinar</SelectItem>
          <SelectItem value="scorm">SCORM</SelectItem>
          <SelectItem value="html5">HTML5</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );

  const renderContentCard = (content: any, type: string) => {
    const getIcon = () => {
      switch (type) {
        case 'webinar':
          return <Video className="h-5 w-5 text-blue-600" />;
        case 'elearning':
          return <FileText className="h-5 w-5 text-green-600" />;
        default:
          return <BookOpen className="h-5 w-5 text-purple-600" />;
      }
    };

    const getTypeColor = () => {
      switch (type) {
        case 'webinar':
          return 'bg-blue-100 text-blue-800';
        case 'elearning':
          return 'bg-green-100 text-green-800';
        default:
          return 'bg-purple-100 text-purple-800';
      }
    };

    const handleCardClick = () => {
      if (type === 'webinar') {
        navigate(`/webinars/${content.id}`);
      } else {
        navigate(`/courses/${content.id}`);
      }
    };

    return (
      <Card key={`${type}-${content.id}`} className="hover:shadow-md transition-shadow cursor-pointer" onClick={handleCardClick}>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-2">
              {getIcon()}
              <div>
                <CardTitle className="text-lg">{content.title}</CardTitle>
                <CardDescription className="mt-1">{content.description}</CardDescription>
              </div>
            </div>
            <Badge className={getTypeColor()}>
              {type.toUpperCase()}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {content.category && (
              <div className="flex items-center text-sm text-gray-600">
                <Filter className="h-4 w-4 mr-2" />
                {content.category}
              </div>
            )}
            
            {content.estimatedDuration && (
              <div className="flex items-center text-sm text-gray-600">
                <Clock className="h-4 w-4 mr-2" />
                {content.estimatedDuration} minutes
              </div>
            )}
            
            {content.duration && (
              <div className="flex items-center text-sm text-gray-600">
                <Clock className="h-4 w-4 mr-2" />
                {content.duration} minutes
              </div>
            )}
            
            <div className="flex items-center justify-between pt-4">
              <div className="text-sm text-gray-500">
                {content.difficulty && (
                  <Badge variant="outline">{content.difficulty}</Badge>
                )}
              </div>
              <Button size="sm" variant="outline" onClick={(e) => {
                e.stopPropagation();
                handleCardClick();
              }}>
                <Eye className="h-4 w-4 mr-1" />
                View Details
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (hasError) {
    console.error('Content Library Errors:', {
      coursesError,
      webinarsError,
      elearningError
    });
    return (
      <div className="text-center py-8">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-red-600 mb-2">Error Loading Content</h3>
        <p className="text-gray-600">
          {coursesError && <div>Courses: {coursesError.message}</div>}
          {webinarsError && <div>Webinars: {webinarsError.message}</div>}
          {elearningError && <div>E-learning: {elearningError.message}</div>}
        </p>
      </div>
    );
  }

  const allContent = [
    ...filteredCourses.map((course: any) => ({ ...course, type: 'course' })),
    ...filteredWebinars.map((webinar: any) => ({ ...webinar, type: 'webinar' })),
    ...filteredElearning.map((course: any) => ({ ...course, type: 'elearning' })),
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Content Library</h2>
          <p className="text-gray-600">Browse and manage available learning content</p>
        </div>
      </div>

      {renderStats()}
      {renderFilters()}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {allContent.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No content found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || selectedCategory !== "all" || selectedFormat !== "all"
                ? "Try adjusting your filters to see more content."
                : "No content is available in the library yet."}
            </p>
            {(searchTerm || selectedCategory !== "all" || selectedFormat !== "all") && (
              <Button 
                variant="outline" 
                onClick={() => {
                  setSearchTerm("");
                  setSelectedCategory("all");
                  setSelectedFormat("all");
                }}
              >
                Clear Filters
              </Button>
            )}
          </div>
        ) : (
          allContent.map((content: any) => renderContentCard(content, content.type))
        )}
      </div>
    </div>
  );
}