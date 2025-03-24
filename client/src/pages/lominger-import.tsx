import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { AlertCircle, CheckCircle2, Trash2 } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useMutation } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { ProtectedRoute } from "@/lib/protected-route";
import { useAuth } from "@/lib/auth";

export default function LomingerImportPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [loaded, setLoaded] = useState<boolean>(false);
  const [importStats, setImportStats] = useState<{
    competencyAreasCreated: number;
    skillsCreated: number;
    skillsUpdated: number;
    skillsRemoved: number;
    errors: number;
  } | null>(null);

  // Check admin status
  useEffect(() => {
    const checkAdminStatus = async () => {
      try {
        // Get updated session
        const sessionResponse = await apiRequest("/api/session", {
          method: "GET",
        });
        
        setIsAdmin(sessionResponse?.user?.isAdmin === true);
        console.log("Admin status:", sessionResponse?.user?.isAdmin);
      } catch (error) {
        console.error("Error checking admin status:", error);
      } finally {
        setLoaded(true);
      }
    };
    
    checkAdminStatus();
  }, []);

  // Regular import mutation
  const { mutate, isPending } = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("/api/lominger/import", {
        method: "POST",
      });
      return response;
    },
    onSuccess: (data) => {
      setImportStats(data.stats);
      toast({
        title: "Import successful",
        description: `Imported Lominger competencies successfully`,
        variant: "default",
      });
    },
    onError: (error: Error) => {
      console.error("Import failed:", error);
      toast({
        title: "Import failed",
        description: error.message || "An error occurred during import",
        variant: "destructive",
      });
    },
  });

  // Direct import using GET endpoint
  const directImportMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("/api/lominger/start-import", {
        method: "GET",
      });
      return response;
    },
    onSuccess: (data) => {
      setImportStats(data.stats);
      toast({
        title: "Direct import successful",
        description: `Imported Lominger competencies successfully using direct method`,
        variant: "default",
      });
    },
    onError: (error: Error) => {
      console.error("Direct import failed:", error);
      toast({
        title: "Direct import failed",
        description: error.message || "An error occurred during direct import",
        variant: "destructive",
      });
    },
  });

  // Show loading state while checking admin status
  if (!loaded) {
    return (
      <ProtectedRoute>
        <div className="container mx-auto py-8">
          <Card>
            <CardHeader>
              <CardTitle>Loading...</CardTitle>
              <CardDescription>
                Checking authorization...
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2">
                <Skeleton className="h-4 w-4 rounded-full animate-spin" />
                <span>Verifying admin access...</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </ProtectedRoute>
    );
  }

  // Show direct import option instead of access denied for admin users
  if (!isAdmin) {
    console.log("User is not admin or admin status could not be verified");
    return (
      <ProtectedRoute>
        <div className="container mx-auto py-8">
          <Card>
            <CardHeader>
              <CardTitle>Not Authorized</CardTitle>
              <CardDescription>
                You must be an administrator to access this page.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Lominger Competencies Import</CardTitle>
            <CardDescription>
              Import the 38 Lominger Competencies into your skills database. This will REMOVE ALL existing skills and replace them with the standardized Korn/Ferry Lominger competency framework.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {importStats ? (
              <div className="space-y-4">
                <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-5">
                  <StatCard
                    title="Competency Areas Created"
                    value={importStats.competencyAreasCreated}
                    icon={<CheckCircle2 className="h-5 w-5 text-green-500" />}
                  />
                  <StatCard
                    title="Skills Created"
                    value={importStats.skillsCreated}
                    icon={<CheckCircle2 className="h-5 w-5 text-green-500" />}
                  />
                  <StatCard
                    title="Skills Updated"
                    value={importStats.skillsUpdated}
                    icon={<CheckCircle2 className="h-5 w-5 text-blue-500" />}
                  />
                  <StatCard
                    title="All Skills Removed"
                    value={importStats.skillsRemoved}
                    icon={<Trash2 className="h-5 w-5 text-orange-500" />}
                  />
                  <StatCard
                    title="Errors"
                    value={importStats.errors}
                    icon={<AlertCircle className="h-5 w-5 text-red-500" />}
                  />
                </div>
                <div className="p-4 border rounded-md bg-green-50">
                  <p className="text-green-700 font-medium">Import Completed Successfully</p>
                  <p className="text-sm text-green-600 mt-1">
                    The Lominger competencies have been imported into your skills database. All previous skills have been completely removed and replaced with the 38 standardized Lominger competencies.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 border rounded-md bg-yellow-50">
                <p className="text-yellow-700 font-medium">Ready to Import</p>
                <p className="text-sm text-yellow-600 mt-1">
                  Click the button below to start importing the 38 Lominger competencies. WARNING: This process will REMOVE ALL existing skills and replace them with competencies like "Ensures Accountability", "Action Oriented", "Strategic Mindset", and more.
                </p>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col space-y-4 sm:flex-row sm:space-y-0 sm:space-x-4">
            <Button 
              disabled={isPending || directImportMutation.isPending || importStats !== null} 
              onClick={() => mutate()}
              className="w-full md:w-auto"
            >
              {isPending ? (
                <>
                  <Skeleton className="h-4 w-4 mr-2 rounded-full animate-spin" />
                  Importing...
                </>
              ) : importStats ? (
                "Import Completed"
              ) : (
                "Import Lominger Competencies"
              )}
            </Button>
            
            <Button 
              variant="outline"
              disabled={isPending || directImportMutation.isPending || importStats !== null} 
              onClick={() => directImportMutation.mutate()}
              className="w-full md:w-auto"
            >
              {directImportMutation.isPending ? (
                <>
                  <Skeleton className="h-4 w-4 mr-2 rounded-full animate-spin" />
                  Direct Import Running...
                </>
              ) : importStats ? (
                "Import Completed"
              ) : (
                "Try Direct Import Method"
              )}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </ProtectedRoute>
  );
}

function StatCard({ title, value, icon }: { title: string; value: number; icon: React.ReactNode }) {
  return (
    <div className="bg-white p-4 rounded-lg border shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-500">{title}</h3>
        {icon}
      </div>
      <p className="text-2xl font-bold mt-2">{value}</p>
    </div>
  );
}