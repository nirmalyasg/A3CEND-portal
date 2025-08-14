
import { useEffect, useState } from 'react';
import { Button } from "@/components/ui/button"; 
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import InteractiveAvatar from '@/components/avatar-simulator/InteractiveAvatar';
import DashboardLayout from '@/components/layout/dashboard-layout';


export default function SessionPage() {
  const [searchParams,setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [scenario, setScenario] = useState(null);
  const [error, setError] = useState('');
  const [sessionStarted, setSessionStarted] = useState(false);
  const [transcriptId, setTranscriptId] = useState(null); // Added transcriptId state
  const [isLoadingSession, setIsLoadingSession] = useState(false);
  const autostart = searchParams.get('autostart') === 'true';

  const scenarioId = searchParams.get('scenarioId');
  const avatarId = searchParams.get('avatarId');

  useEffect(() => {
    const fetchScenario = async () => {
      try {
        const response = await fetch(`/api/avatar/get-scenarios?scenarioId=${scenarioId}`);
        const data = await response.json();
        if (data.scenarios && data.scenarios.length > 0) {
          setScenario(data.scenarios[0]);
          if(data.scenarios[0].skillId){
          const newParams = new URLSearchParams(searchParams); // clone existing
            
          newParams.set("skill", data.scenarios[0].skillId); // add or update
          setSearchParams(newParams)
         }
          }
      } catch (error) {
        console.error('Error fetching scenario:', error);
        setError('Failed to load scenario details');
      }
    };

    if (scenarioId) {
      fetchScenario();
    }
  }, [scenarioId]);

  useEffect(() => {
    const fetchTranscriptId = async () => {
      try {
        // Only attempt to fetch if session is started
        if (!sessionStarted) {
          return;
        }

        const response = await fetch(`/api/get-transcript-id?scenarioId=${scenarioId}&avatarId=${avatarId}`);
        if (!response.ok) {
          // If 404, this is expected for new sessions
          if (response.status === 404) {
            return;
          }
          throw new Error(`Failed to fetch transcript: ${response.status}`);
        }
        const data = await response.json();
        if (data.transcriptId) {
          setTranscriptId(data.transcriptId);
        }
      } catch (error) {
        console.error("Error fetching transcript ID:", error);
        // Only set error for non-404 responses
        if ((error as Error).message !== "Failed to fetch transcript: 404") {
          setError("Failed to load transcript");
        }
      }
    };

    if (scenarioId && avatarId) {
      fetchTranscriptId();
    }
  }, [scenarioId, avatarId, sessionStarted]);

  const initSession = async () => {
    if (!sessionStarted && !isLoadingSession) {
      try {
        setIsLoadingSession(true);
        if (!scenarioId || !avatarId) {
          throw new Error('Missing required parameters');
        }
        setSessionStarted(true);
      } catch (error) {
        console.error("Failed to start session:", error);
        setError("Failed to initialize session. Please try refreshing the page.");
      } finally {
        setIsLoadingSession(false);
      }
    }
  };

  useEffect(() => {
    if (scenarioId && avatarId && autostart === 'true') {
      console.log("Auto-starting session with:", { scenarioId, avatarId });
      initSession();
    }
  }, [scenarioId, avatarId, autostart]);


  if (!scenarioId || !avatarId) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="container mx-auto">
          <h1 className="text-2xl font-bold mb-4">Invalid Session Parameters</h1>
          <Link to="/avatar/practice">
            <Button color="primary">Return to Practice</Button>
          </Link>
        </div>
      </div>
    );
  }

  const startSession = async () => {
    setIsLoadingSession(true);
    setSessionStarted(true);
    try {
      // Get transcript ID from session.  Removed redundant fetch call. Direct to InteractiveAvatar
      // const response = await fetch(`/api/avatar/get-session-transcript-id?sessionId=${sessionId}`);
      // const data = await response.json();

      // if (data.transcriptId) {
      //   setTranscriptId(data.transcriptId);
      //   localStorage.setItem('last_transcript_id', data.transcriptId);
      // }
    } catch (error) {
      console.error('Error getting transcript ID:', error);
      setError('Failed to initialize session');
      setIsLoadingSession(false);
    }
  };

  // Remove redirect and use component directly

  return (
    <DashboardLayout>
    <div className="min-h-screen bg-gray-50 ">
      <div className="container mx-auto p-8">
        <div className="flex items-center gap-4 mb-6">
          <Link to="/avatar/practice" className="text-gray-500 hover:text-gray-700">
            ← Back
          </Link>
          <h1 className="text-2xl font-bold">Practice Session</h1>
        </div>

        {error && (
          <div className="bg-red-100 text-red-700 p-4 rounded-lg mb-4">
            {error}
          </div>
        )}

        {/* Removed unnecessary conditional rendering of the button */}
         {isLoadingSession ? (
            <p>Starting session...</p>
          ) : (
            <InteractiveAvatar
              initialAvatarId={avatarId}
              initialKnowledgeId={scenarioId}
              transcriptId={transcriptId}
              context={scenario?.context || ''}
              description={scenario?.description || ''}
              instructions={scenario?.instructions || ''}
            />
          )}
      </div>
    </div>
    </DashboardLayout>
  );
}