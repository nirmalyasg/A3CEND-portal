import React, { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Navigate, Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ModeToggle } from "@/components/mode-toggle";
import CompanyCoachEngagements from "@/components/engagement/company-coach-engagements";
import CompanyCoachClients from "@/components/engagement/company-coach-clients";
import { Separator } from "@/components/ui/separator";
import { 
  Users, 
  Briefcase, 
  Calendar, 
  Clock, 
  TrendingUp,
  MessageSquare,
  CheckCircle,
  UserCheck,
  Building2,
  Shield,
  ChevronDown,
  ChevronRight,
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Edit,
  Trash2,
  FileText,
  Star,
  Mail,
  Phone,
  MapPin,
  Globe,
  Settings,
  LogOut,
  Menu,
  X,
  Home,
  Zap,
  Target,
  BookOpen,
  Award,
  BarChart3,
  PieChart,
  Activity,
  Coins,
  CreditCard,
  Download,
  Upload,
  Share2,
  Bell,
  HelpCircle,
  ChevronLeft,
  ExternalLink,
  Copy,
  Eye,
  EyeOff,
  Refresh,
  Archive,
  Bookmark,
  Flag,
  Heart,
  Lightbulb,
  Lock,
  Unlock,
  Maximize2,
  Minimize2,
  PlayCircle,
  PauseCircle,
  StopCircle,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Bluetooth,
  Battery,
  Smartphone,
  Tablet,
  Laptop,
  Monitor,
  Camera,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Image,
  Paperclip,
  Send,
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  AtSign,
  Hash,
  Percent,
  DollarSign,
  Euro,
  PoundSterling,
  Yen,
  IndianRupee,
  Bitcoin,
  ShoppingCart,
  ShoppingBag,
  Package,
  Truck,
  Plane,
  Car,
  Bus,
  Train,
  Ship,
  Bike,
  Walk,
  MapPin as Location,
  Compass,
  Navigation,
  Crosshair,
  Move,
  RotateCcw,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Crop,
  Scissors,
  PaintBucket,
  Palette,
  Brush,
  Pen,
  PenTool,
  Highlighter,
  Type,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Quote,
  Code,
  Code2,
  Terminal,
  Cpu,
  HardDrive,
  MemoryStick,
  Database,
  Server,
  Cloud,
  CloudUpload,
  CloudDownload,
  CloudRain,
  CloudSnow,
  Sun,
  Moon,
  Star as StarIcon,
  Sunrise,
  Sunset,
  Wind,
  Snowflake,
  Droplets,
  Thermometer,
  Gauge,
  Timer,
  Stopwatch,
  AlarmClock,
  Calendar as CalendarIcon,
  CalendarDays,
  CalendarX2,
  CalendarPlus,
  CalendarMinus,
  CalendarCheck,
  CalendarClock,
  CalendarRange,
  Clock as ClockIcon,
  Clock12,
  Clock1,
  Clock2,
  Clock3,
  Clock4,
  Clock5,
  Clock6,
  Clock7,
  Clock8,
  Clock9,
  Clock10,
  Clock11
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { format } from "date-fns";
import { Switch } from "@/components/ui/switch";
import { WhatsappIcon } from "@/components/ui/icons";
import {
  encode,
  fancyDateFormat,
  getRelativeTime,
} from "../../../shared/utils";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { isFeatureLive } from "@/lib/utils";

// Company coach dashboard - same interface as regular coach dashboard but with filtered data
export default function CompanyCoachDashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Get the tab from URL query parameters if exists
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get("tab");
  const transcriptId = searchParams.get("id");

  // State for tabs and forms
  const [activeTab, setActiveTab] = useState(tabFromUrl || "dashboard");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [generalAvailability, setGeneralAvailability] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [showEditProfile, setShowEditProfile] = useState(false);

  // Keep activeTab synchronized with URL changes
  useEffect(() => {
    const newTab = searchParams.get("tab");
    if (newTab && newTab !== activeTab) {
      setActiveTab(newTab);
    }
  }, [searchParams, activeTab]);

  // Redirect if not authenticated or not a coach
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Skeleton className="h-8 w-48 mx-auto mb-4" />
          <Skeleton className="h-4 w-32 mx-auto" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (user.userType !== "coach") {
    toast({
      title: "Access Denied",
      description: "This dashboard is only accessible to coaches.",
      variant: "destructive",
    });
    return <Navigate to="/" replace />;
  }

  // Query to get coach's assigned engagements
  const { data: engagements, isLoading: engagementsLoading } = useQuery({
    queryKey: ["/api/coach/engagements"],
    queryFn: async () => {
      const response = await fetch("/api/coach/engagements", {
        credentials: "include"
      });
      if (!response.ok) throw new Error("Failed to fetch engagements");
      return response.json();
    },
  });

  // Query to get coach's assigned clients
  const { data: clients, isLoading: clientsLoading } = useQuery({
    queryKey: ["/api/coach/clients"],
    queryFn: async () => {
      const response = await fetch("/api/coach/clients", {
        credentials: "include"
      });
      if (!response.ok) throw new Error("Failed to fetch clients");
      return response.json();
    },
  });

  // Function to handle tab changes
  const handleTabChange = (newTab: string) => {
    setActiveTab(newTab);
    const newSearchParams = new URLSearchParams(searchParams);
    if (newTab === "dashboard") {
      newSearchParams.delete("tab");
    } else {
      newSearchParams.set("tab", newTab);
    }
    setSearchParams(newSearchParams);
  };

  // Calculate dashboard metrics
  const dashboardMetrics = useMemo(() => {
    const engagementData = engagements?.data || [];
    const clientData = clients?.data || [];

    return {
      totalEngagements: engagementData.length,
      activeEngagements: engagementData.filter((e: any) => e.status === 'active').length,
      totalClients: clientData.length,
      activeClients: clientData.filter((c: any) => c.status === 'active').length,
    };
  }, [engagements, clients]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header with company coach indicator */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Building2 className="h-6 w-6 text-primary" />
                <h1 className="text-xl font-bold">Coach Dashboard</h1>
              </div>
              <Badge variant="secondary" className="flex items-center space-x-1">
                <Shield className="h-3 w-3" />
                <span>Company Assigned</span>
              </Badge>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-muted-foreground">
                Welcome back, {user.displayName || user.username}
              </span>
              <ModeToggle />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content - Using same layout as regular coach dashboard */}
      <div className="container mx-auto px-4 py-8">
        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="engagements">Engagements</TabsTrigger>
            <TabsTrigger value="clients">Clients</TabsTrigger>
            <TabsTrigger value="sessions">Sessions</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            {/* Metrics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Engagements</CardTitle>
                  <Briefcase className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{dashboardMetrics.totalEngagements}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Engagements</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{dashboardMetrics.activeEngagements}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{dashboardMetrics.totalClients}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Clients</CardTitle>
                  <UserCheck className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{dashboardMetrics.activeClients}</div>
                </CardContent>
              </Card>
            </div>

            {/* Notice Card */}
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader>
                <div className="flex items-center space-x-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg">Company Coach Dashboard</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground space-y-2">
                  <p>
                    You are logged in as a coach assigned to a coaching company. 
                    This dashboard shows only the engagements and clients that have been specifically assigned to you.
                  </p>
                  <div className="flex items-start space-x-2 mt-4">
                    <CheckCircle className="h-4 w-4 text-primary mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-medium">Available Features:</p>
                      <ul className="text-xs space-y-1 ml-4">
                        <li>• View assigned engagements and their details</li>
                        <li>• Manage assigned clients and their progress</li>
                        <li>• Access coaching session notes and actions</li>
                        <li>• View client assessment reports and insights</li>
                      </ul>
                    </div>
                  </div>
                  <div className="mt-4 p-3 bg-muted rounded-md">
                    <p className="text-xs text-muted-foreground">
                      <strong>Note:</strong> Financial management, payment gateways, and engagement creation 
                      are managed by the coaching company. For access to additional features, 
                      please contact your coaching company administrator.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Recent Engagements</CardTitle>
                  <CardDescription>Your most recent coaching engagements</CardDescription>
                </CardHeader>
                <CardContent>
                  {engagementsLoading ? (
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  ) : engagements?.data?.length > 0 ? (
                    <div className="space-y-2">
                      {engagements.data.slice(0, 3).map((engagement: any) => (
                        <div key={engagement.id} className="flex items-center justify-between p-2 border rounded">
                          <div>
                            <p className="font-medium text-sm">{engagement.title}</p>
                            <p className="text-xs text-muted-foreground">{engagement.type}</p>
                          </div>
                          <Badge variant={engagement.status === 'active' ? 'default' : 'secondary'}>
                            {engagement.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No engagements assigned yet.</p>
                  )}
                </CardContent>
                <CardFooter>
                  <Button variant="outline" size="sm" onClick={() => handleTabChange("engagements")}>
                    View All Engagements
                  </Button>
                </CardFooter>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Recent Clients</CardTitle>
                  <CardDescription>Your most recent assigned clients</CardDescription>
                </CardHeader>
                <CardContent>
                  {clientsLoading ? (
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  ) : clients?.data?.length > 0 ? (
                    <div className="space-y-2">
                      {clients.data.slice(0, 3).map((client: any) => (
                        <div key={client.id} className="flex items-center justify-between p-2 border rounded">
                          <div>
                            <p className="font-medium text-sm">{client.user?.displayName || client.user?.username || 'Unknown Client'}</p>
                            <p className="text-xs text-muted-foreground">{client.role}</p>
                          </div>
                          <Badge variant={client.status === 'active' ? 'default' : 'secondary'}>
                            {client.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No clients assigned yet.</p>
                  )}
                </CardContent>
                <CardFooter>
                  <Button variant="outline" size="sm" onClick={() => handleTabChange("clients")}>
                    View All Clients
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </TabsContent>

          {/* Sessions Tab */}
          <TabsContent value="sessions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Coaching Sessions</CardTitle>
                <CardDescription>
                  Your coaching sessions with assigned clients.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center text-muted-foreground py-8">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium mb-2">No Sessions Scheduled</p>
                  <p className="text-sm">
                    Schedule sessions with your assigned clients through your coaching company.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notes Tab */}
          <TabsContent value="notes" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Session Notes & Actions</CardTitle>
                <CardDescription>
                  Notes and action items from your coaching sessions.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center text-muted-foreground py-8">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium mb-2">No Notes Available</p>
                  <p className="text-sm">
                    Session notes and action items will appear here after you conduct coaching sessions.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Coach Profile</CardTitle>
                <CardDescription>
                  Your coaching profile information. Contact your coaching company administrator to make changes.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center space-x-4">
                    <Avatar className="h-16 w-16">
                      <AvatarImage src="" />
                      <AvatarFallback>
                        {(user.displayName || user.username || 'U').substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="text-lg font-semibold">{user.displayName || user.username}</h3>
                      <p className="text-sm text-muted-foreground">{user.email}</p>
                      <Badge variant="secondary" className="mt-1">
                        Company Coach
                      </Badge>
                    </div>
                  </div>
                  
                  <Separator />
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Username</Label>
                      <p className="mt-1">{user.username}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Email</Label>
                      <p className="mt-1">{user.email}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Role</Label>
                      <p className="mt-1">Coach (Company Assigned)</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                      <Badge variant="default" className="mt-1">Active</Badge>
                    </div>
                  </div>

                  <div className="mt-6 p-4 bg-muted rounded-lg">
                    <div className="flex items-start space-x-2">
                      <Building2 className="h-5 w-5 text-primary mt-0.5" />
                      <div>
                        <h4 className="font-medium">Company Coach Access</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          As a company-assigned coach, you have access to specific engagements and clients 
                          assigned to you by your coaching company. For profile changes or additional 
                          access requests, please contact your coaching company administrator.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Engagements Tab */}
          <TabsContent value="engagements" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Assigned Engagements</CardTitle>
                <CardDescription>
                  Coaching engagements specifically assigned to you by the coaching company.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CompanyCoachEngagements />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Clients Tab */}
          <TabsContent value="clients" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Assigned Clients</CardTitle>
                <CardDescription>
                  Clients specifically assigned to you within your coaching engagements.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CompanyCoachClients />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}