import { useState, useMemo } from "react";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Course } from "@shared/schema";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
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
  Loader2,
  BookOpen,
  ChevronRight,
  Plus,
  Edit,
  Trash,
  Clock,
  Search,
  Filter,
  Video,
  FileText,
  Link as LinkIcon,
  Music,
  Presentation,
  Table,
  FolderOpen,
  Play,
  Users,
  BarChart3,
  Library,
  Youtube,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function CoursesPage() {
  return (
    <ModernDashboardLayout>
      <ContentLibrary />
    </ModernDashboardLayout>
  );
}

const getContentTypeIcon = (type: string, className: string = "h-5 w-5") => {
  switch (type?.toLowerCase()) {
    case "video":
      return <Video className={`${className} text-blue-500`} />;
    case "youtube":
      return <Youtube className={`${className} text-red-500`} />;
    case "document":
    case "pdf":
      return <FileText className={`${className} text-orange-500`} />;
    case "presentation":
      return <Presentation className={`${className} text-purple-500`} />;
    case "audio":
      return <Music className={`${className} text-green-500`} />;
    case "link":
      return <LinkIcon className={`${className} text-cyan-500`} />;
    case "spreadsheet":
      return <Table className={`${className} text-emerald-500`} />;
    default:
      return <BookOpen className={`${className} text-primary`} />;
  }
};

const getContentTypeBadgeColor = (type: string) => {
  switch (type?.toLowerCase()) {
    case "video":
      return "bg-blue-100 text-blue-700 border-blue-200";
    case "youtube":
      return "bg-red-100 text-red-700 border-red-200";
    case "document":
    case "pdf":
      return "bg-orange-100 text-orange-700 border-orange-200";
    case "presentation":
      return "bg-purple-100 text-purple-700 border-purple-200";
    case "audio":
      return "bg-green-100 text-green-700 border-green-200";
    case "link":
      return "bg-cyan-100 text-cyan-700 border-cyan-200";
    case "spreadsheet":
      return "bg-emerald-100 text-emerald-700 border-emerald-200";
    default:
      return "bg-primary/10 text-primary border-primary/20";
  }
};

const getThumbnailGradient = (type: string) => {
  switch (type?.toLowerCase()) {
    case "video":
      return "from-blue-500 to-blue-600";
    case "youtube":
      return "from-red-500 to-red-600";
    case "document":
    case "pdf":
      return "from-orange-500 to-orange-600";
    case "presentation":
      return "from-purple-500 to-purple-600";
    case "audio":
      return "from-green-500 to-green-600";
    case "link":
      return "from-cyan-500 to-cyan-600";
    case "spreadsheet":
      return "from-emerald-500 to-emerald-600";
    default:
      return "from-[#00a2b8] to-[#0087a0]";
  }
};

export const ContentLibrary = ({ learnerId }: { learnerId?: number }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.isAdmin;
  const isCoach = user?.userType === "coach";
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedContentType, setSelectedContentType] = useState("all");
  const [isAlertDialogOpen, setIsAlertDialogOpen] = useState(false);
  const [courseToDelete, setCourseToDelete] = useState<number | null>(null);

  const endpoint =
    isAdmin || isCoach ? "/api/courses" : "/api/courses/enrolled";

  const { data: coursesResponse, isLoading } = useQuery<{
    success: boolean;
    data: Course[];
  }>({
    queryKey: [endpoint, learnerId ?? ""],
    queryFn: async () => {
      return await apiRequest(
        learnerId ? `/api/courses/enrolled?learnerId=${learnerId}` : endpoint,
      );
    },
  });

  const deleteCourse = useMutation({
    mutationFn: async (courseId: number) => {
      try {
        const response = await apiRequest(`/api/courses/${courseId}`, {
          method: "DELETE",
        });
        return { response, courseId, success: true };
      } catch (error) {
        return {
          response: {
            success: false,
            message: error instanceof Error ? error.message : "Unknown error",
          },
          courseId,
          success: false,
        };
      }
    },
    onSuccess: (data) => {
      const { response, courseId: deletedCourseId, success } = data;

      if (!success || !response.success) {
        toast({
          title: "Deletion failed",
          description:
            response.message ||
            "The server reported failure to delete the content.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Content deleted",
        description:
          response.message || "The content has been successfully deleted.",
        variant: "default",
      });

      queryClient.setQueryData(["/api/courses"], (oldData: any) => {
        if (!oldData || !oldData.success || !oldData.data) return oldData;
        return {
          ...oldData,
          data: oldData.data.filter(
            (course: any) => course.id !== deletedCourseId,
          ),
        };
      });

      queryClient.setQueryData(["/api/courses/enrolled"], (oldData: any) => {
        if (!oldData || !oldData.success || !oldData.data) return oldData;
        return {
          ...oldData,
          data: oldData.data.filter(
            (course: any) => course.id !== deletedCourseId,
          ),
        };
      });

      queryClient.removeQueries({
        queryKey: ["/api/courses", deletedCourseId],
      });

      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/courses/enrolled"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learning-paths"] });

      setIsAlertDialogOpen(false);
      setCourseToDelete(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: `Failed to delete content: ${error.message}`,
        variant: "destructive",
      });
      setIsAlertDialogOpen(false);
    },
  });

  const handleDeleteClick = (e: React.MouseEvent, courseId: number) => {
    e.stopPropagation();
    setCourseToDelete(courseId);
    setIsAlertDialogOpen(true);
  };

  const confirmDelete = () => {
    if (courseToDelete) {
      deleteCourse.mutate(courseToDelete);
    }
  };

  const courses = coursesResponse?.success ? coursesResponse.data : [];

  const categories = useMemo(() => {
    const cats = new Set(courses.map((course) => course.category).filter(Boolean));
    return Array.from(cats);
  }, [courses]);

  const contentTypes = useMemo(() => {
    const types = new Set(courses.map((course: any) => course.contentType || "course").filter(Boolean));
    return Array.from(types);
  }, [courses]);

  const filteredCourses = useMemo(() => {
    return courses.filter((course: any) => {
      const matchesSearch =
        course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.description?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory =
        selectedCategory === "all" || course.category === selectedCategory;
      const matchesContentType =
        selectedContentType === "all" || (course.contentType || "course") === selectedContentType;
      return matchesSearch && matchesCategory && matchesContentType;
    });
  }, [courses, searchTerm, selectedCategory, selectedContentType]);

  const stats = useMemo(() => {
    return {
      total: courses.length,
      videos: courses.filter((c: any) => c.contentType === "video" || c.contentType === "youtube").length,
      documents: courses.filter((c: any) => c.contentType === "document" || c.contentType === "pdf").length,
      courses: courses.filter((c: any) => !c.contentType || c.contentType === "course").length,
    };
  }, [courses]);

  return (
    <>
      <div className="p-6 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Library className="h-6 w-6 text-primary" />
              </div>
              <h1 className="text-2xl font-bold" data-testid="text-page-title">
                {isAdmin || isCoach ? "Content Library" : learnerId ? "Enrolled Content" : "My Content Library"}
              </h1>
            </div>
            <p className="text-muted-foreground">
              {isAdmin || isCoach
                ? "Browse and manage all learning content - courses, videos, documents, and more"
                : learnerId
                ? "View enrolled content for this learner"
                : "Access your enrolled content and track your progress"}
            </p>
          </div>
          {isAdmin && (
            <Button 
              onClick={() => navigate("/courses/create")}
              className="bg-primary hover:bg-primary/90"
              data-testid="button-add-content"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Content
            </Button>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="border-l-4 border-l-primary">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Content</p>
                  <p className="text-2xl font-bold">{stats.total}</p>
                </div>
                <FolderOpen className="h-8 w-8 text-primary/40" />
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Videos</p>
                  <p className="text-2xl font-bold">{stats.videos}</p>
                </div>
                <Video className="h-8 w-8 text-blue-500/40" />
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-orange-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Documents</p>
                  <p className="text-2xl font-bold">{stats.documents}</p>
                </div>
                <FileText className="h-8 w-8 text-orange-500/40" />
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-purple-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Courses</p>
                  <p className="text-2xl font-bold">{stats.courses}</p>
                </div>
                <BookOpen className="h-8 w-8 text-purple-500/40" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search content by title or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
              data-testid="input-search"
            />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full sm:w-[180px]" data-testid="select-category">
              <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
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
          <Select value={selectedContentType} onValueChange={setSelectedContentType}>
            <SelectTrigger className="w-full sm:w-[180px]" data-testid="select-content-type">
              <SelectValue placeholder="Content Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="course">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  <span>Courses</span>
                </div>
              </SelectItem>
              <SelectItem value="video">
                <div className="flex items-center gap-2">
                  <Video className="h-4 w-4 text-blue-500" />
                  <span>Videos</span>
                </div>
              </SelectItem>
              <SelectItem value="youtube">
                <div className="flex items-center gap-2">
                  <Youtube className="h-4 w-4 text-red-500" />
                  <span>YouTube</span>
                </div>
              </SelectItem>
              <SelectItem value="document">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-orange-500" />
                  <span>Documents</span>
                </div>
              </SelectItem>
              <SelectItem value="pdf">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-orange-500" />
                  <span>PDFs</span>
                </div>
              </SelectItem>
              <SelectItem value="presentation">
                <div className="flex items-center gap-2">
                  <Presentation className="h-4 w-4 text-purple-500" />
                  <span>Presentations</span>
                </div>
              </SelectItem>
              <SelectItem value="audio">
                <div className="flex items-center gap-2">
                  <Music className="h-4 w-4 text-green-500" />
                  <span>Audio</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Content Grid */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : filteredCourses.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="p-4 bg-muted rounded-full mb-4">
                <FolderOpen className="h-8 w-8 text-muted-foreground" />
              </div>
              <CardTitle className="mb-2">
                {courses.length === 0
                  ? isAdmin || isCoach
                    ? "No Content Available"
                    : "No Enrolled Content"
                  : "No matching content found"}
              </CardTitle>
              <CardDescription className="text-center max-w-md">
                {courses.length === 0
                  ? isAdmin || isCoach
                    ? "The content library is empty. Click 'Add Content' to create courses, upload videos, or add documents."
                    : learnerId
                    ? "Learner has no enrolled content yet."
                    : "You don't have any content enrolled yet."
                  : "Try adjusting your search or filters to find what you're looking for."}
              </CardDescription>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course) => (
              <Card
                key={course.id}
                className="group cursor-pointer hover:shadow-xl transition-all duration-300 overflow-hidden border-0 shadow-md"
                onClick={() => navigate(`/courses/${course.id}?tab=coachees`)}
                data-testid={`card-content-${course.id}`}
              >
                {/* Thumbnail Area */}
                <div className={`relative h-36 bg-gradient-to-br ${getThumbnailGradient((course as any).contentType || "course")} flex items-center justify-center overflow-hidden`}>
                  {/* Custom Thumbnail Image */}
                  {(course as any).thumbnailUrl && (
                    <img 
                      src={(course as any).thumbnailUrl} 
                      alt={course.title}
                      className="absolute inset-0 w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  )}
                  
                  {/* Pattern Background */}
                  <div className="absolute inset-0 opacity-10">
                    <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                      <defs>
                        <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                          <path d="M 10 0 L 0 0 0 10" fill="none" stroke="white" strokeWidth="0.5"/>
                        </pattern>
                      </defs>
                      <rect width="100" height="100" fill="url(#grid)" />
                    </svg>
                  </div>
                  
                  {/* Content Type Icon */}
                  <div className="relative z-10 p-4 bg-white/20 backdrop-blur-sm rounded-full group-hover:scale-110 transition-transform duration-300">
                    {getContentTypeIcon((course as any).contentType || "course", "h-10 w-10 text-white")}
                  </div>
                  
                  {/* Play Button Overlay for Videos */}
                  {((course as any).contentType === "video" || (course as any).contentType === "youtube") && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="p-3 bg-white/90 rounded-full">
                        <Play className="h-6 w-6 text-primary" />
                      </div>
                    </div>
                  )}

                  {/* Admin Actions */}
                  {isAdmin && (
                    <div
                      className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        variant="secondary"
                        size="icon"
                        className="h-8 w-8 bg-white/90 hover:bg-white shadow-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/courses/${course.id}/edit`);
                        }}
                        title="Edit content"
                        data-testid={`button-edit-${course.id}`}
                      >
                        <Edit className="h-4 w-4 text-primary" />
                      </Button>
                      <Button
                        variant="secondary"
                        size="icon"
                        className="h-8 w-8 bg-white/90 hover:bg-red-50 shadow-sm"
                        onClick={(e) => handleDeleteClick(e, course.id)}
                        title="Delete content"
                        data-testid={`button-delete-${course.id}`}
                      >
                        <Trash className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  )}

                  {/* Category Badge */}
                  {course.category && (
                    <Badge
                      variant="secondary"
                      className="absolute bottom-3 left-3 bg-white/90 text-gray-700 text-xs"
                    >
                      {course.category}
                    </Badge>
                  )}
                </div>

                {/* Content Info */}
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg line-clamp-1 group-hover:text-primary transition-colors" title={course.title}>
                    {course.title}
                  </CardTitle>
                  <CardDescription className="line-clamp-2 min-h-[40px]">
                    {course.description}
                  </CardDescription>
                </CardHeader>

                <CardFooter className="border-t pt-4 flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <Badge
                      variant="outline"
                      className={`${getContentTypeBadgeColor((course as any).contentType || "course")} text-xs capitalize`}
                    >
                      {(course as any).contentType || "course"}
                    </Badge>
                    <span className="text-xs text-muted-foreground flex items-center">
                      <Clock className="h-3 w-3 mr-1" />
                      {course.estimatedDuration} min
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-primary hover:text-primary/80 hover:bg-primary/10 px-2"
                  >
                    View <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Delete confirmation dialog */}
      <AlertDialog open={isAlertDialogOpen} onOpenChange={setIsAlertDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              content and all associated materials.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export const CourseCards = ContentLibrary;
