import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useLocation, Link } from "wouter";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

export default function ResultsPage() {
  return (
    <ModernDashboardLayout>
      <div className="container mx-auto p-8">
        <div className="flex items-center gap-4 mb-6">
          <Link
            to="/avatar/dashboard"
            className="text-gray-500 hover:text-gray-700"
          >
            ← Back
          </Link>
          <h1 className="text-2xl font-bold">All Session Context</h1>
        </div>
        <SessionResults />
      </div>
    </ModernDashboardLayout>
  );
}

export const SessionResults = ({ userId }: { userId?: number }) => {
  const [transcript, setTranscript] = useState("");
  const [structuredTranscript, setStructuredTranscript] = useState<
    string | null
  >(null);
  const [analysis, setAnalysis] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const fetchTranscripts = async () => {
    const res = await fetch(
      userId
        ? `/api/avatar/get-transcripts?userId=${userId}`
        : "/api/avatar/get-transcripts",
    );
    const data = await res.json();
    if (!data.success) throw new Error("Failed to fetch transcripts");
    return data.transcripts;
  };
  const { isLoading: loading, data } = useQuery({
    queryKey: userId
      ? ["/avatar/get-transcripts", userId]
      : ["/avatar/get-transcripts"],
    queryFn: fetchTranscripts,
    enabled: !!user?.id,
  });
  //  useEffect(() => {
  //    const processTranscript = async (rawTranscript: string) => {
  //      try {
  //        const response = await fetch("/api/avatar/process-transcript", {
  //          method: "POST",
  //          headers: {
  //            "Content-Type": "application/json",
  //          },
  //          body: JSON.stringify({ transcript: rawTranscript }),
  //        });
  //        const data = await response.json();
  //        setStructuredTranscript(data.structured_transcript);
  //      } catch (error) {
  //        console.error("Error processing transcript:", error);
  //        setStructuredTranscript(rawTranscript); // Fallback to raw transcript
  //      } finally {
  //        setIsLoading(false);
  //      }
  //    };

  //    const savedTranscript = localStorage.getItem("conversation_transcript");
  //    if (!savedTranscript) {
  //      setIsLoading(false)
  //      setStructuredTranscript('')
  // // setLocation(-1);
  //    } else {
  //      setTranscript(savedTranscript);
  //      processTranscript(savedTranscript);
  //    }
  //  }, [navigate]);

  const handleNewSession = () => {
    localStorage.removeItem("conversation_transcript");
    setLocation("/avatar/practice");
  };
  return (
    <>
      {/* <Card className="p-6">
        <h1 className="text-2xl font-bold mb-4">Session Results</h1>
        <div className="mb-6">
          <h2 className="text-xl font-semibold mb-2">
            Conversation Analysis
          </h2>
          {isLoading ? (
            <div className="flex justify-center p-4">
              <LoadingSpinner className="mr-2" /> Processing transcript...
            </div>
          ) : structuredTranscript ? (
            <>
              <pre className="bg-gray-100 p-4 rounded-lg whitespace-pre-wrap text-black">
                {structuredTranscript}
              </pre>
              {isAnalyzing ? (
                <div className="flex justify-center p-4 mt-4">
                  <Spinner className="mr-2" /> Analyzing transcript...
                </div>
              ) : analysis ? (
                <pre className="bg-gray-100 p-4 rounded-lg mt-4 whitespace-pre-wrap text-black">
                  {JSON.stringify(analysis, null, 2)}
                </pre>
              ) : (
                <p className="mt-4 text-gray-600">No analysis available.</p>
              )}
            </>
          ) : (
            <div className="bg-gray-100 p-4 rounded-lg text-gray-600">
              No transcript available
            </div>
          )}
        </div>
        <Button
          color="primary"
          onClick={() => {
            // Ensure any lingering sessions are properly closed before starting a new one
            try {
              // If you have access to the widget reference, you could close it here
              window.sessionStorage.removeItem("heygen_session_data");
            } catch (error) {
              console.error("Error cleaning up before new session:", error);
            }

            // Call the original handler
            handleNewSession();
          }}
        >
          Start New Session
        </Button>
      </Card>
    */}
      {loading ? (
        <div className="flex justify-center p-4">
          <LoadingSpinner className="mr-2" />
        </div>
      ) : data?.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <>
            {data?.map((item: Record<string, any>, index: number) => (
              <Card
                key={index}
                className="flex flex-col h-full rounded-2xl shadow-md"
              >
                <CardHeader>
                  {/* <CardTitle className="text-base">Session Context</CardTitle> */}
                </CardHeader>
                <CardContent className="flex-1 ">
                  <p className="text-base mb-4">
                    {item?.context || item?.scenario_context}
                  </p>
                  <p className="text-muted-foreground">
                    {item?.instructions || item?.scenario_instructions}
                  </p>
                </CardContent>
                <CardFooter>
                  <Link
                    className="w-full"
                    to={
                      user?.userType === "coach"
                        ? `/coach-dashboard?tab=avatar&id=${item?.id}`
                        : `/avatar/session-results/?id=${item?.id}`
                    }
                  >
                    <Button className="w-full">View Session Analysis</Button>
                  </Link>
                </CardFooter>
              </Card>
            ))}
          </>
        </div>
      ) : (
        <div>
          <p className="text-center mt-10">No Session Found</p>
        </div>
      )}
    </>
  );
};
